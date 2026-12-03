import "server-only";
import { cookies } from "next/headers";
import { db, now, uid } from "./db";
import { getStoreState } from "./drops";
import { getVisibleProduct, getProductById, type Product, type Variant } from "./products";
import { getSettings } from "./settings";

const CART_COOKIE = "c87_cart";

export type CartLine = {
  variant: Variant; product: Product; quantity: number; unit_minor: number | null; line_minor: number | null;
  problem: string | null;
};
export type Cart = { id: string | null; lines: CartLine[]; count: number; subtotal_minor: number; currency: string; valid: boolean };

async function cartId(create: boolean): Promise<string | null> {
  const jar = await cookies();
  const id = jar.get(CART_COOKIE)?.value;
  if (id && db().prepare("SELECT 1 FROM carts WHERE id = ?").get(id)) return id;
  if (!create) return null;
  const nid = uid();
  db().prepare("INSERT INTO carts (id, created_at, updated_at) VALUES (?, ?, ?)").run(nid, now(), now());
  jar.set(CART_COOKIE, nid, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return nid;
}

function variantWithProduct(variantId: string) {
  return db().prepare("SELECT v.*, p.slug AS product_slug FROM variants v JOIN products p ON p.id = v.product_id WHERE v.id = ?").get(variantId) as (Variant & { product_slug: string }) | undefined;
}

/** Validate that a variant can be bought by this visitor right now. Returns an error message or null. */
async function purchasable(variantId: string, qty: number): Promise<string | null> {
  const state = await getStoreState();
  if (!state.access) return "The store is currently closed.";
  const v = variantWithProduct(variantId);
  if (!v) return "This item no longer exists.";
  const p = await getVisibleProduct(v.product_slug);
  if (!p) return "This item is not currently available.";
  if (p.price_minor == null && v.price_minor == null) return "This item has no confirmed price yet.";
  if (v.inventory == null) return "Stock for this size has not been confirmed.";
  if (v.inventory <= 0) return "Sold out.";
  if (qty > v.inventory) return `Only ${v.inventory} available.`;
  return null;
}

export async function addToCart(variantId: string, qty = 1): Promise<{ ok: boolean; error?: string }> {
  if (!Number.isInteger(qty) || qty < 1 || qty > 10) return { ok: false, error: "Invalid quantity." };
  const id = await cartId(true);
  const existing = db().prepare("SELECT quantity FROM cart_items WHERE cart_id = ? AND variant_id = ?").get(id, variantId) as { quantity: number } | undefined;
  const target = (existing?.quantity ?? 0) + qty;
  const err = await purchasable(variantId, target);
  if (err) return { ok: false, error: err };
  db().prepare(
    "INSERT INTO cart_items (cart_id, variant_id, quantity, added_at) VALUES (?, ?, ?, ?) ON CONFLICT(cart_id, variant_id) DO UPDATE SET quantity = excluded.quantity"
  ).run(id, variantId, target, now());
  db().prepare("UPDATE carts SET updated_at = ? WHERE id = ?").run(now(), id);
  return { ok: true };
}

export async function setQuantity(variantId: string, qty: number): Promise<{ ok: boolean; error?: string }> {
  const id = await cartId(false);
  if (!id) return { ok: false, error: "No cart." };
  if (qty <= 0) {
    db().prepare("DELETE FROM cart_items WHERE cart_id = ? AND variant_id = ?").run(id, variantId);
    return { ok: true };
  }
  if (!Number.isInteger(qty) || qty > 10) return { ok: false, error: "Invalid quantity." };
  const err = await purchasable(variantId, qty);
  if (err) return { ok: false, error: err };
  db().prepare("UPDATE cart_items SET quantity = ? WHERE cart_id = ? AND variant_id = ?").run(qty, id, variantId);
  return { ok: true };
}

export async function getCart(): Promise<Cart> {
  const id = await cartId(false);
  const settingsCurrency = getSettings().currency;
  if (!id) return { id: null, lines: [], count: 0, subtotal_minor: 0, currency: settingsCurrency, valid: false };
  const items = db().prepare("SELECT variant_id, quantity FROM cart_items WHERE cart_id = ? ORDER BY added_at").all(id) as { variant_id: string; quantity: number }[];
  const lines: CartLine[] = [];
  for (const it of items) {
    const v = variantWithProduct(it.variant_id);
    if (!v) continue;
    const product = getProductById(v.product_id);
    if (!product) continue;
    const unit = v.price_minor ?? product.price_minor;
    lines.push({
      variant: v, product, quantity: it.quantity, unit_minor: unit, line_minor: unit == null ? null : unit * it.quantity,
      problem: await purchasable(v.id, it.quantity),
    });
  }
  const currency = lines[0]?.product.currency ?? settingsCurrency;
  const mixed = lines.some((l) => l.product.currency !== currency);
  return {
    id, lines, count: lines.reduce((s, l) => s + l.quantity, 0),
    subtotal_minor: lines.reduce((s, l) => s + (l.line_minor ?? 0), 0), currency,
    valid: lines.length > 0 && !mixed && lines.every((l) => !l.problem),
  };
}

export async function cartCount(): Promise<number> {
  const id = await cartId(false);
  if (!id) return 0;
  return (db().prepare("SELECT COALESCE(SUM(quantity),0) AS n FROM cart_items WHERE cart_id = ?").get(id) as { n: number }).n;
}

export async function clearCart() {
  const id = await cartId(false);
  if (id) db().prepare("DELETE FROM cart_items WHERE cart_id = ?").run(id);
}
