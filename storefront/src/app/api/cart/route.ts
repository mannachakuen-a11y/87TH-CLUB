import { NextResponse, type NextRequest } from "next/server";
import { addToCart, getCart, setQuantity } from "@/lib/cart";
import { err, sameOrigin } from "@/lib/http";

export async function GET() {
  const c = await getCart();
  return NextResponse.json({ count: c.count, subtotal_minor: c.subtotal_minor, currency: c.currency, valid: c.valid });
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return err("Forbidden", 403);
  const body = await req.json().catch(() => null) as { action?: string; variantId?: string; quantity?: number } | null;
  if (!body?.variantId || typeof body.variantId !== "string") return err("variantId required");
  const qty = Number(body.quantity ?? 1);
  const r = body.action === "set" ? await setQuantity(body.variantId, qty) : await addToCart(body.variantId, qty);
  return r.ok ? NextResponse.json({ ok: true }) : err(r.error ?? "Could not update cart", 409);
}
