import "server-only";
import crypto from "node:crypto";
import type { SheetData, CellData } from "./importer";

/**
 * Google Sheets / Drive access for catalogue import. One of:
 *   GOOGLE_SERVICE_ACCOUNT_JSON  service-account key JSON (raw or base64). Share the
 *                                spreadsheet + image folder with the service account email.
 *   GOOGLE_ACCESS_TOKEN          short-lived OAuth user token with drive.readonly scope.
 *   GOOGLE_API_KEY               only works when the sheet is shared "anyone with the link".
 */
let cached: { token: string; exp: number } | null = null;

export function googleConfigured() {
  return !!(process.env.GOOGLE_SERVICE_ACCOUNT_JSON || process.env.GOOGLE_ACCESS_TOKEN || process.env.GOOGLE_API_KEY);
}

async function accessToken(): Promise<string | null> {
  if (process.env.GOOGLE_ACCESS_TOKEN) return process.env.GOOGLE_ACCESS_TOKEN;
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  const json = JSON.parse(raw.trim().startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8"));
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const iat = Math.floor(Date.now() / 1000);
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
    iss: json.client_email, scope: "https://www.googleapis.com/auth/spreadsheets.readonly https://www.googleapis.com/auth/drive.readonly",
    aud: "https://oauth2.googleapis.com/token", iat, exp: iat + 3600,
  })}`;
  const sig = crypto.createSign("RSA-SHA256").update(unsigned).sign(json.private_key, "base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${sig}` }),
  });
  const tok = await res.json();
  if (!res.ok) throw new Error(`Google auth failed: ${tok.error_description ?? tok.error ?? res.status}`);
  cached = { token: tok.access_token, exp: Date.now() + tok.expires_in * 1000 };
  return cached.token;
}

async function gfetch(url: string): Promise<Response> {
  const token = await accessToken();
  const u = new URL(url);
  if (!token && process.env.GOOGLE_API_KEY) u.searchParams.set("key", process.env.GOOGLE_API_KEY);
  return fetch(u, { headers: token ? { Authorization: `Bearer ${token}` } : {}, signal: AbortSignal.timeout(30_000) });
}

export function spreadsheetIdFrom(input: string): string {
  return input.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/)?.[1] ?? input.trim();
}

/** Fetch EVERY tab of a spreadsheet, including hyperlinks and =IMAGE() formulas. */
export async function fetchSpreadsheet(idOrUrl: string): Promise<{ title: string; sheets: SheetData[] }> {
  if (!googleConfigured()) throw new Error("Google access is not configured. Set GOOGLE_SERVICE_ACCOUNT_JSON (recommended), GOOGLE_ACCESS_TOKEN or GOOGLE_API_KEY.");
  const id = spreadsheetIdFrom(idOrUrl);
  const fields = "properties(title),sheets(properties(title,sheetId),data(rowData(values(formattedValue,hyperlink,userEnteredValue,textFormatRuns(format(link))))))";
  const res = await gfetch(`https://sheets.googleapis.com/v4/spreadsheets/${id}?includeGridData=true&fields=${encodeURIComponent(fields)}`);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = body?.error?.message ?? res.statusText;
    if (res.status === 403 || res.status === 404) throw new Error(`Google returned ${res.status} for spreadsheet ${id}: ${msg}. Share the sheet with the service-account email (Viewer).`);
    throw new Error(`Google Sheets API error ${res.status}: ${msg}`);
  }
  type GCell = { formattedValue?: string; hyperlink?: string; userEnteredValue?: { formulaValue?: string }; textFormatRuns?: { format?: { link?: { uri?: string } } }[] };
  const sheets: SheetData[] = (body.sheets ?? []).map((s: { properties: { title: string }; data?: { rowData?: { values?: GCell[] }[] }[] }) => ({
    title: s.properties.title,
    rows: (s.data?.[0]?.rowData ?? []).map((r) => (r.values ?? []).map((c): CellData => ({
      text: (c.formattedValue ?? "").trim(),
      link: c.hyperlink ?? c.textFormatRuns?.find((t) => t.format?.link?.uri)?.format?.link?.uri,
      formula: c.userEnteredValue?.formulaValue,
    }))),
    images: new Map(),
  }));
  return { title: body.properties?.title ?? id, sheets };
}

export function driveFileId(url: string): string | null {
  return url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([a-zA-Z0-9-_]+)/)?.[1]
    ?? url.match(/drive\.google\.com\/thumbnail\?id=([a-zA-Z0-9-_]+)/)?.[1]
    ?? url.match(/lh\d\.googleusercontent\.com\/d\/([a-zA-Z0-9-_]+)/)?.[1] ?? null;
}

/** Download an image: Drive files through the authorised API, everything else directly. */
export async function downloadImage(url: string): Promise<Buffer> {
  const id = driveFileId(url);
  let res: Response;
  if (id && googleConfigured()) res = await gfetch(`https://www.googleapis.com/drive/v3/files/${id}?alt=media&supportsAllDrives=true`);
  else if (id) res = await fetch(`https://drive.google.com/uc?export=download&id=${id}`, { signal: AbortSignal.timeout(20_000) });
  else res = await fetch(url, { signal: AbortSignal.timeout(20_000), headers: { "User-Agent": "Mozilla/5.0 (catalogue importer)" } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const len = Number(res.headers.get("content-length") ?? 0);
  if (len > 15 * 1024 * 1024) throw new Error("image larger than 15 MB");
  return Buffer.from(await res.arrayBuffer());
}
