import { NextResponse, type NextRequest } from "next/server";
import crypto from "node:crypto";
import { getSettings } from "@/lib/settings";
import { grantAccessCookie, hashAccessCode } from "@/lib/auth";
import { err, sameOrigin } from "@/lib/http";

const attempts = new Map<string, { n: number; t: number }>();

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return err("Forbidden", 403);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const a = attempts.get(ip);
  if (a && Date.now() - a.t < 10 * 60_000 && a.n >= 10) return err("Too many attempts. Try again later.", 429);
  const s = getSettings();
  if (!s.access_code_enabled || !s.access_code_hash) return err("Access codes are not active.", 403);
  const { code } = (await req.json().catch(() => ({}))) as { code?: string };
  const given = hashAccessCode(String(code ?? ""));
  const ok = given.length === s.access_code_hash.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(s.access_code_hash));
  if (!ok) {
    attempts.set(ip, { n: (a && Date.now() - a.t < 10 * 60_000 ? a.n : 0) + 1, t: a?.t && Date.now() - a.t < 10 * 60_000 ? a.t : Date.now() });
    return err("Invalid access code.", 401);
  }
  await grantAccessCookie(s.access_code_hash);
  return NextResponse.json({ ok: true });
}
