import "server-only";
import crypto from "node:crypto";
import { db, now, uid } from "./db";
import { slugify } from "./format";
import { CATEGORY_TAXONOMY } from "./constants";
import { getSettings } from "./settings";
import { storeMedia } from "./media";
import { downloadImage } from "./google";
import { uniqueSlug } from "./products";

export type CellData = { text: string; link?: string; formula?: string };
export type SheetData = { title: string; rows: CellData[][]; images: Map<number, Buffer[]> };

type Field = "name" | "brand" | "price" | "currency" | "sizes" | "colours" | "description" | "stock" | "sku" | "images" | "category" | "condition" | "collection" | "technical" | "source_link" | "notes";

const HEADERS: [Field, RegExp][] = [
  ["name", /^(product\s*)?(names?|title|item(\s*name)?|product)$/],
  ["brand", /^(original\s*)?(brand|designer|label|vendor|maker)s?$/],
  ["price", /^(retail\s*|selling\s*|sale\s*)?prices?(\s*\(.*\))?$/],
  ["currency", /^currency$/],
  ["sizes", /^(available\s*)?sizes?(\s*available)?$/],
  ["colours", /^colou?r(s|way|ways)?$/],
  ["description", /^(product\s*)?(description|details?)$/],
  ["stock", /^(stock|qty|quantity|inventory|units|in\s*stock|stock\s*(qty|level|count))$/],
  ["sku", /^(sku|code|product\s*code|item\s*code|style\s*code|style\s*no\.?)$/],
  ["images", /^(product\s*)?(photos?|images?|pictures?|pics?|image\s*(links?|urls?)|photo\s*links?)$/],
  ["category", /^(category|categories|type|product\s*type|department)$/],
  ["condition", /^condition$/],
  ["collection", /^(collection|drop|release)$/],
  ["technical", /^(material|materials|fabric|composition|technical(\s*details)?|specs?|specifications?)$/],
  ["source_link", /^(.*\s)?(links?|urls?)$/],
  ["notes", /^(notes?|my\s*review|review|comments?|qc\s*photos?)$/],
];

function fieldFor(header: string): Field | null {
  const h = header.toLowerCase().replace(/\s+/g, " ").trim();
  if (!h) return null;
  for (const [f, re] of HEADERS) if (re.test(h)) return f;
  return null;
}

const CURRENCY_TOKENS: [RegExp, string][] = [
  [/\b(kes|ksh|kshs)\b\.?/i, "KES"], [/\busd\b|us\$/i, "USD"], [/\beur\b|€/i, "EUR"], [/\bgbp\b|£/i, "GBP"],
  [/\b(cny|rmb)\b/i, "CNY"], [/\bjpy\b/i, "JPY"], [/¥/, "CNY"], [/\$/, "USD"],
];

export function parsePrice(raw: string, headerCurrency: string | null): { minor: number; currency: string | null }[] {
  if (!raw.trim()) return [];
  return raw.split(/[|｜\/\n]+/).map((part) => {
    const num = part.replace(/,/g, "").match(/-?\d+(\.\d+)?/);
    if (!num) return null;
    const cur = CURRENCY_TOKENS.find(([re]) => re.test(part))?.[1] ?? headerCurrency;
    return { minor: Math.round(parseFloat(num[0]) * 100), currency: cur };
  }).filter((x): x is { minor: number; currency: string | null } => !!x && x.minor >= 0);
}

const SIZE_WORDS: Record<string, string> = {
  "XX-SMALL": "XXS", "X-SMALL": "XS", "EXTRA SMALL": "XS", SMALL: "S", MEDIUM: "M", LARGE: "L", "X-LARGE": "XL", "EXTRA LARGE": "XL",
  "XX-LARGE": "XXL", "2X-LARGE": "XXL", "2XL": "XXL", "XXX-LARGE": "XXXL", "3X-LARGE": "XXXL", "3XL": "XXXL", "ONE SIZE": "OS", "O/S": "OS",
};

export function parseList(raw: string): string[] {
  return raw.split(/[,;|\n]+|\s\/\s|\s{2,}/).map((s) => s.trim()).filter(Boolean);
}
export function normSize(s: string) { const u = s.toUpperCase().replace(/\s+/g, " ").trim(); return SIZE_WORDS[u] ?? u; }

/** "S:2, M:3" → {S:2, M:3}; "5" → total 5. */
export function parseStock(raw: string): { total: number | null; perSize: Record<string, number> | null } {
  const t = raw.trim();
  if (!t) return { total: null, perSize: null };
  const pairs = [...t.matchAll(/([A-Za-z0-9.\- ]+?)\s*[:=x×-]\s*(\d+)/g)];
  if (pairs.length > 1 || (pairs.length === 1 && /[a-z]/i.test(pairs[0][1]))) {
    const perSize: Record<string, number> = {};
    for (const [, s, n] of pairs) perSize[normSize(s)] = parseInt(n, 10);
    return { total: Object.values(perSize).reduce((a, b) => a + b, 0), perSize };
  }
  if (/^(sold\s*out|out\s*of\s*stock|none)$/i.test(t)) return { total: 0, perSize: null };
  const n = t.match(/^\d+$/);
  return { total: n ? parseInt(n[0], 10) : null, perSize: null };
}

const IMAGE_FORMULA = /=IMAGE\(\s*"([^"]+)"/i;
const URL_RE = /https?:\/\/[^\s"'<>]+/g;

function cellUrls(c: CellData | undefined): string[] {
  if (!c) return [];
  const out = new Set<string>();
  const f = c.formula?.match(IMAGE_FORMULA)?.[1];
  if (f) out.add(f);
  if (c.link) out.add(c.link);
  for (const m of c.text.match(URL_RE) ?? []) out.add(m);
  return [...out];
}

function inferCategory(text: string): { slug: string; keyword: string } | null {
  const t = ` ${text.toLowerCase()} `;
  let best: { slug: string; keyword: string } | null = null;
  for (const c of CATEGORY_TAXONOMY) for (const k of c.keywords) {
    if (new RegExp(`[^a-z]${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}s?[^a-z]`).test(t) && (!best || k.length > best.keyword.length)) best = { slug: c.slug, keyword: k };
  }
  return best;
}

export type ReviewItem = { name: string; sheet: string; row: number; flags: string[]; productId?: string };
export type ImportReport = {
  source: string; spreadsheet: string; started_at: number; finished_at: number;
  sheets: { title: string; rows: number; headerRow: number | null; columns: Record<string, string>; products: number; note?: string }[];
  totals: { found: number; created: number; updated: number; imported: number; duplicatesInSource: number; missingImages: number; missingPrices: number; missingSizes: number; missingStock: number; needsReview: number; skippedRows: number; imagesDownloaded: number; imageFailures: number };
  review: ReviewItem[];
  skipped: { sheet: string; row: number; text: string; reason: string }[];
  conflicts: { name: string; sheet: string; row: number; detail: string }[];
  imageFailures: { name: string; url: string; error: string }[];
  dryRun: boolean;
};

type Parsed = {
  key: string; sheet: string; row: number; name: string; brand: string | null; sku: string | null; currency: string | null; price_minor: number | null;
  priceRaw: string; sizes: string[]; colours: string[]; description: string | null; technical: string | null; condition: string | null;
  categoryText: string | null; categoryFromSection: boolean; collection: string | null; stock: ReturnType<typeof parseStock>; imageUrls: string[]; embedded: Buffer[];
  sourceData: Record<string, string>; flags: string[];
};

export async function runImport(sheets: SheetData[], opts: { source: string; spreadsheet: string; dryRun?: boolean; downloadImages?: boolean }): Promise<ImportReport> {
  const started = now();
  const settings = getSettings();
  const storeCurrency = settings.currency.toUpperCase();
  const report: ImportReport = {
    source: opts.source, spreadsheet: opts.spreadsheet, started_at: started, finished_at: 0, sheets: [],
    totals: { found: 0, created: 0, updated: 0, imported: 0, duplicatesInSource: 0, missingImages: 0, missingPrices: 0, missingSizes: 0, missingStock: 0, needsReview: 0, skippedRows: 0, imagesDownloaded: 0, imageFailures: 0 },
    review: [], skipped: [], conflicts: [], imageFailures: [], dryRun: !!opts.dryRun,
  };
  const parsed = new Map<string, Parsed>();

  for (const sheet of sheets) {
    // 1. locate the header row (first row in the top 40 with a name column + one other known column)
    let headerRow = -1; let cols = new Map<number, Field>(); let headerCurrency: string | null = null;
    for (let r = 0; r < Math.min(sheet.rows.length, 40); r++) {
      const m = new Map<number, Field>();
      sheet.rows[r].forEach((c, i) => { const f = fieldFor(c.text); if (f && ![...m.values()].includes(f)) m.set(i, f); });
      if ([...m.values()].includes("name") && m.size >= 2) {
        headerRow = r; cols = m;
        const priceIdx = [...m.entries()].find(([, f]) => f === "price")?.[0];
        if (priceIdx != null) headerCurrency = CURRENCY_TOKENS.find(([re]) => re.test(sheet.rows[r][priceIdx].text))?.[1] ?? null;
        break;
      }
    }
    const meta = { title: sheet.title, rows: sheet.rows.length, headerRow: headerRow >= 0 ? headerRow + 1 : null, columns: {} as Record<string, string>, products: 0, note: undefined as string | undefined };
    report.sheets.push(meta);
    if (headerRow < 0) { meta.note = "No product header row found (needs a Name/Product column plus at least one other recognised column)."; continue; }
    cols.forEach((f, i) => (meta.columns[sheet.rows[headerRow][i].text] = f));
    const col = (f: Field) => [...cols.entries()].find(([, v]) => v === f)?.[0];
    let sectionHint: string | null = null;

    for (let r = headerRow + 1; r < sheet.rows.length; r++) {
      const row = sheet.rows[r];
      const get = (f: Field) => { const i = col(f); return i == null ? undefined : row[i]; };
      const name = (get("name")?.text ?? "").replace(/\s+/g, " ").trim();
      const others = [...cols.entries()].filter(([, f]) => f !== "name").some(([i]) => row[i]?.text || row[i]?.link || row[i]?.formula);
      const embedded = sheet.images.get(r) ?? [];
      if (!name) continue;
      if (fieldFor(name) === "name") continue; // repeated header row
      if (!others && !embedded.length) {
        report.skipped.push({ sheet: sheet.title, row: r + 1, text: name, reason: "Name only — treated as a section heading" });
        sectionHint = name; continue;
      }
      const flags: string[] = [];
      const priceRaw = get("price")?.text ?? "";
      const explicitCurrency = get("currency")?.text?.trim().toUpperCase() || null;
      const prices = parsePrice(priceRaw, explicitCurrency ?? headerCurrency);
      let price = prices.find((p) => p.currency === storeCurrency) ?? prices[0] ?? null;
      if (price && !price.currency) { flags.push(`Price has no currency in source ("${priceRaw}") — confirm it is ${storeCurrency}`); price = { ...price, currency: storeCurrency }; }
      if (!price) flags.push(priceRaw ? `Price could not be read ("${priceRaw}")` : "Missing price");
      else if (price.currency !== storeCurrency) flags.push(`Price is in ${price.currency}, store currency is ${storeCurrency} — not converted`);

      const sizes = parseList(get("sizes")?.text ?? "").map(normSize);
      const colours = parseList(get("colours")?.text ?? "").map((c) => c.toUpperCase());
      const stock = parseStock(get("stock")?.text ?? "");
      const imageUrls = [...new Set([...cellUrls(get("images")), ...(col("images") == null ? [] : [])])];
      const brand = get("brand")?.text?.trim() || null;
      const sku = get("sku")?.text?.trim() || null;
      const sourceData: Record<string, string> = {};
      cols.forEach((f, i) => { const c = row[i]; if (c?.text || c?.link) sourceData[sheet.rows[headerRow][i].text || f] = [c.text, c.link].filter(Boolean).join(" ") ; });

      if (!brand) flags.push("Missing original brand");
      if (!sizes.length) flags.push("Missing sizes");
      if (stock.total == null) flags.push("Missing stock quantity");
      else if (!stock.perSize && sizes.length > 1) flags.push(`Stock given as a total (${stock.total}) — per-size quantities required`);
      if (!imageUrls.length && !embedded.length) flags.push("Missing product images");
      if (!get("description")?.text) flags.push("No description in source");
      if (get("source_link")?.link || get("source_link")?.text) flags.push("Source has a supplier/agent link (stored privately in source data, not shown to customers)");

      const key = sku ? `sku:${sku.toLowerCase()}` : `name:${slugify([brand ?? "", name, colours.join(" ")].join(" "))}`;
      const prev = parsed.get(key);
      if (prev) {
        report.totals.duplicatesInSource++;
        if (prev.price_minor !== (price?.minor ?? null)) report.conflicts.push({ name, sheet: sheet.title, row: r + 1, detail: `Also on "${prev.sheet}" row ${prev.row} with a different price (${prev.priceRaw} vs ${priceRaw}). First occurrence kept.` });
        prev.imageUrls = [...new Set([...prev.imageUrls, ...imageUrls])];
        prev.embedded.push(...embedded);
        continue;
      }
      parsed.set(key, {
        key, sheet: sheet.title, row: r + 1, name, brand, sku, currency: price?.currency ?? null, price_minor: price?.minor ?? null, priceRaw,
        sizes, colours, description: get("description")?.text || null, technical: get("technical")?.text || null, condition: get("condition")?.text || null,
        categoryText: get("category")?.text || sectionHint, categoryFromSection: !get("category")?.text && !!sectionHint, collection: get("collection")?.text || null, stock, imageUrls, embedded, sourceData, flags,
      });
      meta.products++;
    }
  }

  report.totals.found = parsed.size;
  const cats = db().prepare("SELECT id, slug, name FROM categories").all() as { id: number; slug: string; name: string }[];

  for (const p of parsed.values()) {
    // category: explicit column/section → taxonomy match; otherwise inferred from the product name (flagged)
    let categoryId: number | null = null;
    const match = (txt: string) => cats.find((c) => c.name.toLowerCase() === txt.toLowerCase() || c.slug === slugify(txt)) ?? (() => { const m = inferCategory(txt); return m ? cats.find((c) => c.slug === m.slug) : undefined; })();
    const fromColumn = p.categoryText && !p.categoryFromSection ? match(p.categoryText) : undefined;
    const fromName = inferCategory(p.name);
    const fromSection = p.categoryText && p.categoryFromSection ? match(p.categoryText) : undefined;
    if (fromColumn) categoryId = fromColumn.id;
    else if (fromName) {
      categoryId = cats.find((c) => c.slug === fromName.slug)!.id;
      p.flags.push(fromSection && fromSection.id !== categoryId
        ? `Category inferred from name ("${fromName.keyword}"); section heading said "${p.categoryText}" — confirm`
        : `Category inferred from name ("${fromName.keyword}") — confirm`);
    } else if (fromSection) { categoryId = fromSection.id; p.flags.push(`Category taken from section heading "${p.categoryText}" — confirm`); }
    else p.flags.push("No category — assign one");

    if (!p.price_minor) report.totals.missingPrices += p.price_minor == null ? 1 : 0;
    if (!p.sizes.length) report.totals.missingSizes++;
    if (p.stock.total == null) report.totals.missingStock++;
    if (opts.dryRun) {
      if (!p.imageUrls.length && !p.embedded.length) report.totals.missingImages++;
      report.review.push({ name: p.name, sheet: p.sheet, row: p.row, flags: p.flags });
      continue;
    }

    // images: embedded image bytes first, then resolved links
    const stored: { url: string; source: string | null }[] = [];
    for (const buf of p.embedded) {
      try { stored.push({ url: storeMedia(buf, "products"), source: null }); report.totals.imagesDownloaded++; }
      catch (e) { report.imageFailures.push({ name: p.name, url: "(embedded image)", error: (e as Error).message }); }
    }
    if (opts.downloadImages !== false) {
      for (const url of p.imageUrls) {
        const already = db().prepare("SELECT url FROM product_images WHERE source_url = ?").get(url) as { url: string } | undefined;
        if (already) { stored.push({ url: already.url, source: url }); continue; }
        try { stored.push({ url: storeMedia(await downloadImage(url), "products"), source: url }); report.totals.imagesDownloaded++; }
        catch (e) { report.totals.imageFailures++; report.imageFailures.push({ name: p.name, url, error: (e as Error).message }); p.flags.push(`Image could not be retrieved: ${url}`); }
      }
    }
    if (!stored.length) { report.totals.missingImages++; if (!p.flags.includes("Missing product images")) p.flags.push("No retrievable product images"); }

    const t = now();
    const existing = db().prepare("SELECT id, status FROM products WHERE source_key = ?").get(p.key) as { id: string; status: string } | undefined;
    const ready = p.price_minor != null && stored.length > 0 && (p.currency ?? storeCurrency) === storeCurrency;
    let productId: string;
    db().transaction(() => {
      if (existing) {
        productId = existing.id;
        db().prepare(
          `UPDATE products SET name=?, brand=COALESCE(?, brand), price_minor=COALESCE(?, price_minor), currency=COALESCE(?, currency),
           description=COALESCE(description, ?), technical_details=COALESCE(technical_details, ?), condition=COALESCE(?, condition),
           category_id=COALESCE(category_id, ?), source_sheet=?, source_row=?, source_data=?, review_flags=?, updated_at=? WHERE id=?`
        ).run(p.name, p.brand, p.price_minor, p.currency, p.description, p.technical, p.condition, categoryId, p.sheet, p.row, JSON.stringify(p.sourceData), JSON.stringify(p.flags), t, productId);
        report.totals.updated++;
      } else {
        productId = uid();
        db().prepare(
          `INSERT INTO products (id, slug, name, brand, category_id, description, technical_details, condition, currency, price_minor, status, visibility,
           source_key, source_sheet, source_row, source_data, review_flags, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?, 'public', ?,?,?,?,?,?,?)`
        ).run(productId, uniqueSlug([p.brand, p.name].filter(Boolean).join(" ")), p.name, p.brand, categoryId, p.description, p.technical, p.condition,
          p.currency ?? storeCurrency, p.price_minor, ready ? "active" : "draft", p.key, p.sheet, p.row, JSON.stringify(p.sourceData), JSON.stringify(p.flags), t, t);
        report.totals.created++;
      }
      // variants: size × colour; stock only when the source states it unambiguously
      const sizes = p.sizes.length ? p.sizes : [null];
      const colours = p.colours.length ? p.colours : [null];
      let pos = 0;
      for (const s of sizes) for (const c of colours) {
        let inv: number | null = null;
        if (p.stock.perSize && s && p.stock.perSize[s] != null && colours.length === 1) inv = p.stock.perSize[s];
        else if (!p.stock.perSize && p.stock.total != null && sizes.length === 1 && colours.length === 1) inv = p.stock.total;
        const v = db().prepare("SELECT id, inventory FROM variants WHERE product_id = ? AND COALESCE(size,'') = ? AND COALESCE(colour,'') = ?").get(productId!, s ?? "", c ?? "") as { id: string; inventory: number | null } | undefined;
        const sku = p.sku && sizes.length * colours.length === 1 ? p.sku : p.sku ? `${p.sku}-${[s, c].filter(Boolean).join("-")}` : null;
        if (v) db().prepare("UPDATE variants SET inventory = COALESCE(?, inventory), sku = COALESCE(sku, ?), position = ? WHERE id = ?").run(inv, sku, pos, v.id);
        else db().prepare("INSERT INTO variants (id, product_id, size, colour, sku, inventory, position) VALUES (?,?,?,?,?,?,?)").run(uid(), productId!, s, c, sku, inv, pos);
        pos++;
      }
      const maxPos = (db().prepare("SELECT COALESCE(MAX(position), -1) AS m FROM product_images WHERE product_id = ?").get(productId!) as { m: number }).m;
      stored.forEach((img, i) => {
        if (!db().prepare("SELECT 1 FROM product_images WHERE product_id = ? AND url = ?").get(productId!, img.url))
          db().prepare("INSERT INTO product_images (product_id, url, alt, position, source_url) VALUES (?,?,?,?,?)").run(productId!, img.url, [p.brand, p.name].filter(Boolean).join(" "), maxPos + 1 + i, img.source);
      });
      if (p.collection) {
        const slug = slugify(p.collection);
        db().prepare("INSERT OR IGNORE INTO collections (slug, title) VALUES (?, ?)").run(slug, p.collection.toUpperCase());
        const cid = (db().prepare("SELECT id FROM collections WHERE slug = ?").get(slug) as { id: number }).id;
        db().prepare("INSERT OR IGNORE INTO product_collections (product_id, collection_id) VALUES (?, ?)").run(productId!, cid);
      }
    })();
    report.totals.imported++;
    if (p.flags.length) report.review.push({ name: p.name, sheet: p.sheet, row: p.row, flags: p.flags, productId: productId! });
  }
  report.totals.needsReview = report.review.filter((r) => r.flags.length).length;
  report.totals.skippedRows = report.skipped.length;
  report.finished_at = now();
  if (!opts.dryRun) {
    db().prepare("INSERT INTO import_runs (source, started_at, finished_at, ok, report) VALUES (?, ?, ?, 1, ?)").run(opts.source, started, report.finished_at, JSON.stringify(report));
  }
  return report;
}

export function recordFailedImport(source: string, error: string) {
  db().prepare("INSERT INTO import_runs (source, started_at, finished_at, ok, report) VALUES (?, ?, ?, 0, ?)").run(source, now(), now(), JSON.stringify({ error }));
}

// ── File parsers ─────────────────────────────────────────────────────────────
export async function sheetsFromXlsx(buf: Buffer): Promise<SheetData[]> {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf as unknown as ArrayBuffer);
  const out: SheetData[] = [];
  wb.eachSheet((ws) => {
    const rows: CellData[][] = [];
    ws.eachRow({ includeEmpty: true }, (row, rn) => {
      const cells: CellData[] = [];
      row.eachCell({ includeEmpty: true }, (cell, cn) => {
        const v = cell.value as unknown;
        let text = "", link: string | undefined, formula: string | undefined;
        if (v && typeof v === "object") {
          const o = v as { text?: unknown; hyperlink?: string; formula?: string; result?: unknown; richText?: { text: string }[] };
          if (o.richText) text = o.richText.map((t) => t.text).join("");
          else if (o.text != null) text = typeof o.text === "object" ? ((o.text as { richText?: { text: string }[] }).richText ?? []).map((t) => t.text).join("") : String(o.text);
          else if (o.formula) { formula = `=${o.formula}`; text = o.result == null ? "" : String(o.result); }
          if (o.hyperlink) link = o.hyperlink;
        } else if (v != null) text = cell.text ?? String(v);
        if (!link && cell.hyperlink) link = cell.hyperlink;
        cells[cn - 1] = { text: text.trim(), link, formula };
      });
      rows[rn - 1] = Array.from(cells, (c) => c ?? { text: "" });
    });
    const images = new Map<number, Buffer[]>();
    for (const img of ws.getImages()) {
      const media = wb.getImage(Number(img.imageId)) as { buffer?: Buffer };
      const rowIdx = Math.floor(img.range.tl.nativeRow ?? (img.range.tl as unknown as { row: number }).row);
      if (media?.buffer) images.set(rowIdx, [...(images.get(rowIdx) ?? []), Buffer.from(media.buffer)]);
    }
    out.push({ title: ws.name, rows: Array.from(rows, (r) => r ?? []), images });
  });
  return out;
}

export function sheetsFromCsv(text: string, title = "CSV"): SheetData[] {
  const rows: CellData[][] = []; let row: CellData[] = []; let cur = ""; let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ",") { row.push({ text: cur.trim() }); cur = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push({ text: cur.trim() }); rows.push(row); row = []; cur = ""; }
    else cur += ch;
  }
  if (cur || row.length) { row.push({ text: cur.trim() }); rows.push(row); }
  return [{ title, rows, images: new Map() }];
}

export const sourceHash = (s: string) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 10);
