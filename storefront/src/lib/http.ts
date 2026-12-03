import "server-only";
import { NextResponse, type NextRequest } from "next/server";

/** Reject cross-site POSTs to JSON route handlers (server actions have their own check). */
export function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser clients; still subject to cookies being SameSite=Lax
  try { return new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host")); } catch { return false; }
}

export const err = (message: string, status = 400) => NextResponse.json({ error: message }, { status });
