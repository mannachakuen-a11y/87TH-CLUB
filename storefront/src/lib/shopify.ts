import "server-only";
import crypto from "node:crypto";
import { db, now, uid } from "./db";
import { getProductById } from "./products";

/**
 * Shopify integration. All tokens are read from server environment variables
 * and never reach the browser.
 *
 *   SHOPIFY_STORE_DOMAIN              your-store.myshopify.com
 *   SHOPIFY_STOREFRONT_PRIVATE_TOKEN  (or SHOPIFY_STOREFRONT_TOKEN) — cart + checkout
 *   SHOPIFY_ADMIN_TOKEN               Admin API access token — product/inventory sync
 *   SHOPIFY_LOCATION_ID               gid://shopify/Location/… — inventory location
 *   SHOPIFY_WEBHOOK_SECRET            webhook signing secret — order ingestion
 *   SHOPIFY_API_VERSION               default 2025-10
 */
const cfg = () => ({
  domain: process.env.SHOPIFY_STORE_DOMAIN?.replace(/^https?:\/\//, "").replace(/\/$/, ""),
  sfPrivate: process.env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN,
  sfPublic: process.env.SHOPIFY_STOREFRONT_TOKEN,
  admin: process.env.SHOPIFY_ADMIN_TOKEN,
  location: process.env.SHOPIFY_LOCATION_ID,
  webhookSecret: process.env.SHOPIFY_WEBHOOK_SECRET,
  version: process.env.SHOPIFY_API_VERSION || "2025-10",
});

export function shopifyStatus() {
  const c = cfg();
  return {
    storefront: !!(c.domain && (c.sfPrivate || c.sfPublic)),
    admin: !!(c.domain && c.admin),
    location: !!c.location,
    webhooks: !!c.webhookSecret,
    domain: c.domain ?? null,
  };
}

async function storefront<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const c = cfg();
  if (!c.domain || !(c.sfPrivate || c.sfPublic)) throw new Error("Shopify Storefront API is not configured.");
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (c.sfPrivate) headers["Shopify-Storefront-Private-Token"] = c.sfPrivate;
  else headers["X-Shopify-Storefront-Access-Token"] = c.sfPublic!;
  const res = await fetch(`https://${c.domain}/api/${c.version}/graphql.json`, { method: "POST", headers, body: JSON.stringify({ query, variables }), cache: "no-store" });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.errors) throw new Error(`Shopify Storefront error (${res.status}): ${JSON.stringify(json.errors ?? json).slice(0, 300)}`);
  return json.data as T;
}

async function admin<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const c = cfg();
  if (!c.domain || !c.admin) throw new Error("Shopify Admin API is not configured.");
  const res = await fetch(`https://${c.domain}/admin/api/${c.version}/graphql.json`, {
    method: "POST", headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": c.admin }, body: JSON.stringify({ query, variables }), cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.errors) throw new Error(`Shopify Admin error (${res.status}): ${JSON.stringify(json.errors ?? json).slice(0, 300)}`);
  return json.data as T;
}

/** Live connectivity test used by the admin dashboard. */
export async function testShopify(): Promise<{ storefront: string; admin: string }> {
  const out = { storefront: "not configured", admin: "not configured" };
  const s = shopifyStatus();
  if (s.storefront) {
    try { const d = await storefront<{ shop: { name: string } }>("{ shop { name } }", {}); out.storefront = `connected: ${d.shop.name}`; }
    catch (e) { out.storefront = `failed: ${(e as Error).message}`; }
  }
  if (s.admin) {
    try { const d = await admin<{ shop: { name: string; currencyCode: string } }>("{ shop { name currencyCode } }", {}); out.admin = `connected: ${d.shop.name} (${d.shop.currencyCode})`; }
    catch (e) { out.admin = `failed: ${(e as Error).message}`; }
  }
  return out;
}

/** Create a Shopify cart and return its hosted checkout URL. */
export async function createCheckout(lines: { shopifyVariantId: string; quantity: number }[], email?: string): Promise<string> {
  const data = await storefront<{ cartCreate: { cart: { checkoutUrl: string } | null; userErrors: { message: string }[] } }>(
    `mutation cartCreate($input: CartInput!) { cartCreate(input: $input) { cart { id checkoutUrl } userErrors { field message } } }`,
    { input: { lines: lines.map((l) => ({ merchandiseId: l.shopifyVariantId, quantity: l.quantity })), ...(email ? { buyerIdentity: { email } } : {}) } }
  );
  if (data.cartCreate.userErrors.length || !data.cartCreate.cart) throw new Error(data.cartCreate.userErrors.map((e) => e.message).join("; ") || "Shopify did not return a checkout.");
  return data.cartCreate.cart.checkoutUrl;
}

/** Push one product (with variants, stock and photos) to Shopify via productSet. Idempotent. */
export async function syncProductToShopify(productId: string, siteUrl: string): Promise<string> {
  const p = getProductById(productId);
  if (!p) throw new Error("Product not found");
  if (p.price_minor == null) throw new Error(`"${p.name}" has no price — cannot sync.`);
  const c = cfg();
  const hasSize = p.variants.some((v) => v.size), hasColour = p.variants.some((v) => v.colour);
  const options: { name: string; values: { name: string }[] }[] = [];
  if (hasSize) options.push({ name: "Size", values: [...new Set(p.variants.map((v) => v.size ?? "One Size"))].map((name) => ({ name })) });
  if (hasColour) options.push({ name: "Colour", values: [...new Set(p.variants.map((v) => v.colour ?? "Default"))].map((name) => ({ name })) });
  if (!options.length) options.push({ name: "Title", values: [{ name: "Default Title" }] });
  const variants = (p.variants.length ? p.variants : []).map((v) => ({
    optionValues: [
      ...(hasSize ? [{ optionName: "Size", name: v.size ?? "One Size" }] : []),
      ...(hasColour ? [{ optionName: "Colour", name: v.colour ?? "Default" }] : []),
      ...(!hasSize && !hasColour ? [{ optionName: "Title", name: "Default Title" }] : []),
    ],
    price: ((v.price_minor ?? p.price_minor!) / 100).toFixed(2),
    ...(v.sku ? { sku: v.sku } : {}),
    ...(c.location && v.inventory != null ? { inventoryItem: { tracked: true }, inventoryQuantities: [{ locationId: c.location, name: "available", quantity: v.inventory }] } : {}),
  }));
  if (!variants.length) throw new Error(`"${p.name}" has no variants — add at least one size/stock row.`);
  const files = p.images.map((i) => ({ originalSource: i.url.startsWith("http") ? i.url : `${siteUrl}${i.url}`, contentType: "IMAGE", alt: i.alt ?? p.name }));
  const input = {
    ...(p.shopify_product_id ? { id: p.shopify_product_id } : {}),
    title: p.name, handle: p.slug, vendor: p.brand ?? "THE 87TH CLUB", productType: p.category?.name ?? "",
    descriptionHtml: (p.description ?? "").replace(/</g, "&lt;").replace(/\n/g, "<br>"),
    status: p.status === "active" ? "ACTIVE" : "DRAFT", productOptions: options, variants, files,
  };
  const data = await admin<{ productSet: { product: { id: string; variants: { nodes: { id: string; sku: string | null; selectedOptions: { name: string; value: string }[] }[] } } | null; userErrors: { message: string }[] } }>(
    `mutation productSet($input: ProductSetInput!, $synchronous: Boolean!) { productSet(synchronous: $synchronous, input: $input) {
      product { id variants(first: 250) { nodes { id sku selectedOptions { name value } } } } userErrors { field message } } }`,
    { input, synchronous: true }
  );
  if (data.productSet.userErrors.length || !data.productSet.product) throw new Error(data.productSet.userErrors.map((e) => e.message).join("; "));
  const prod = data.productSet.product;
  db().transaction(() => {
    db().prepare("UPDATE products SET shopify_product_id = ?, updated_at = ? WHERE id = ?").run(prod.id, now(), p.id);
    for (const v of p.variants) {
      const match = prod.variants.nodes.find((n) => {
        const o = Object.fromEntries(n.selectedOptions.map((s) => [s.name, s.value]));
        return (!hasSize || o.Size === (v.size ?? "One Size")) && (!hasColour || o.Colour === (v.colour ?? "Default"));
      });
      if (match) db().prepare("UPDATE variants SET shopify_variant_id = ? WHERE id = ?").run(match.id, v.id);
    }
  })();
  return prod.id;
}

export function verifyWebhook(raw: string, hmac: string | null): boolean {
  const secret = cfg().webhookSecret;
  if (!secret || !hmac) return false;
  const digest = crypto.createHmac("sha256", secret).update(raw, "utf8").digest("base64");
  const a = Buffer.from(digest), b = Buffer.from(hmac);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

type ShopifyOrder = {
  id: number; admin_graphql_api_id?: string; name: string; email?: string; created_at: string; currency: string;
  financial_status?: string; fulfillment_status?: string | null; subtotal_price?: string; total_price?: string;
  total_shipping_price_set?: { shop_money: { amount: string } };
  shipping_address?: Record<string, unknown> | null; shipping_lines?: { title: string }[];
  customer?: { first_name?: string; last_name?: string } | null;
  line_items: { variant_id: number | null; sku?: string; title: string; variant_title?: string; quantity: number; price: string; vendor?: string }[];
};

const minor = (s?: string) => (s == null ? null : Math.round(parseFloat(s) * 100));

/** Record a real Shopify order (from a verified webhook) and decrement local stock exactly once. */
export function recordShopifyOrder(o: ShopifyOrder) {
  const t = now();
  const gid = o.admin_graphql_api_id ?? `gid://shopify/Order/${o.id}`;
  const existing = db().prepare("SELECT id, inventory_applied FROM orders WHERE shopify_order_id = ?").get(gid) as { id: string; inventory_applied: number } | undefined;
  const lines = o.line_items.map((l) => ({ title: l.title, variant_title: l.variant_title ?? null, sku: l.sku ?? null, quantity: l.quantity, price_minor: minor(l.price), vendor: l.vendor ?? null, shopify_variant_id: l.variant_id ? `gid://shopify/ProductVariant/${l.variant_id}` : null }));
  const name = [o.customer?.first_name, o.customer?.last_name].filter(Boolean).join(" ") || null;
  db().transaction(() => {
    let id = existing?.id;
    if (!id) {
      id = uid();
      db().prepare(
        `INSERT INTO orders (id, number, shopify_order_id, email, customer_name, financial_status, fulfillment_status, currency, subtotal_minor, shipping_minor, total_minor,
         shipping_address, shipping_method, line_items, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
      ).run(id, o.name, gid, o.email ?? null, name, o.financial_status ?? null, o.fulfillment_status ?? "unfulfilled", o.currency, minor(o.subtotal_price), minor(o.total_shipping_price_set?.shop_money.amount),
        minor(o.total_price), JSON.stringify(o.shipping_address ?? null), o.shipping_lines?.[0]?.title ?? null, JSON.stringify(lines), Date.parse(o.created_at) || t, t);
    } else {
      db().prepare("UPDATE orders SET financial_status = ?, fulfillment_status = COALESCE(?, fulfillment_status), updated_at = ? WHERE id = ?")
        .run(o.financial_status ?? null, o.fulfillment_status ?? null, t, id);
    }
    if (!existing?.inventory_applied) {
      for (const l of lines) {
        const v = (l.shopify_variant_id && db().prepare("SELECT id FROM variants WHERE shopify_variant_id = ?").get(l.shopify_variant_id))
          || (l.sku && db().prepare("SELECT id FROM variants WHERE sku = ?").get(l.sku)) as { id: string } | undefined;
        if (v) db().prepare("UPDATE variants SET inventory = MAX(COALESCE(inventory, 0) - ?, 0) WHERE id = ?").run(l.quantity, (v as { id: string }).id);
      }
      db().prepare("UPDATE orders SET inventory_applied = 1 WHERE id = ?").run(id);
    }
  })();
}
