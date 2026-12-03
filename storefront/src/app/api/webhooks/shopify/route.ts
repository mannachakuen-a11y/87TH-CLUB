import { NextResponse, type NextRequest } from "next/server";
import { recordShopifyOrder, verifyWebhook } from "@/lib/shopify";

/** Register in Shopify for topics orders/create, orders/paid, orders/updated, orders/fulfilled. */
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!verifyWebhook(raw, req.headers.get("x-shopify-hmac-sha256"))) return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  const topic = req.headers.get("x-shopify-topic") ?? "";
  if (topic.startsWith("orders/")) {
    try { recordShopifyOrder(JSON.parse(raw)); } catch (e) { console.error("[webhook]", e); return NextResponse.json({ error: "processing failed" }, { status: 500 }); }
  }
  return NextResponse.json({ ok: true });
}
