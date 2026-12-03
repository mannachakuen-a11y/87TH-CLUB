import "server-only";
import { cookies } from "next/headers";
import { db, now, uid } from "./db";
import { slugify, sizeLabel } from "./format";
import { SIZE_ORDER } from "./constants";
import { getSettings } from "./settings";

export type Variant = {
  id: string; product_id: string; size: string | null; colour: string | null; sku: string | null;
  price_minor: number | null; inventory: number | null; position: number; shopify_variant_id: string | null;
};
export type Image = { id: number; product_id: string; url: string; alt: string | null; position: number; source_url: string | null };
export type ProductRow = {
  id: string; slug: string; name: string; brand: string | null; category_id: number | null;
  description: string | null; technical_details: string | null; size_guide: string | null; condition: string | null;
  currency: string; price_minor: number | null; compare_at_minor: number | null;
  status: "active" | "draft" | "archived"; visibility: "public" | "hidden";
  source_key: string | null; source_sheet: string | null; source_row: number | null; source_data: string | null;
  review_flags: string; shopify_product_id: string | null; created_at: number; updated_at: number;
};
export type Product = ProductRow & {
  category: { slug: string; name: string } | null;
  images: Image[]; variants: Variant[];
  sizes: string[]; colours: string[];
  available: boolean;        // has price and stock on at least one variant
  inventory: number | null;  // total known inventory (null = unknown)
  flags: string[];
};

export type Availability = "in_stock" | "sold_out" | "unavailable";
export const availabilityOf = (p: Product): Availability =>
  p.price_minor == null ? "unavailable" : p.available ? "in_stock" : p.inventory == null ? "unavailable" : "sold_out";

export function sortSizes(a: string, b: string) {
  const ia = SIZE_ORDER.indexOf(a.toUpperCase()), ib = SIZE_ORDER.indexOf(b.toUpperCase());
  if (ia >= 0 && ib >= 0) return ia - ib;
  if (ia >= 0) return -1;
  if (ib >= 0) return 1;
  const na = parseFloat(a), nb = parseFloat(b);
  if (!isNaN(na) && !isNaN(nb)) return na - nb;
  return a.localeCompare(b);
}

/** Admin preview cookie: lets an administrator see a drop's products before it opens. */
export async function previewDropId(): Promise<string | null> {
  const id = (await cookies()).get("c87_preview_drop")?.value;
  if (!id) return null;
  const { isAdmin } = await import("./auth");
  return (await isAdmin()) ? id : null; // the cookie is ignored for everyone except an authenticated admin
}

// SQL predicate: product is part of the public storefront right now.
const VISIBLE_SQL = `p.status = 'active' AND p.visibility = 'public' AND (
  NOT EXISTS (SELECT 1 FROM drop_products dp WHERE dp.product_id = p.id)
  OR EXISTS (SELECT 1 FROM drop_products dp JOIN drops d ON d.id = dp.drop_id WHERE dp.product_id = p.id AND (
       (d.status = 'scheduled' AND d.opens_at <= @t AND (d.closes_at IS NULL OR d.closes_at > @t))
    OR d.id = @preview
    OR (d.after_close = 'keep' AND (d.status = 'archived' OR (d.status = 'scheduled' AND d.closes_at IS NOT NULL AND d.closes_at <= @t)))
  ))
)`;

function hydrate(rows: ProductRow[]): Product[] {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const ph = ids.map(() => "?").join(",");
  const imgs = db().prepare(`SELECT * FROM product_images WHERE product_id IN (${ph}) ORDER BY position, id`).all(...ids) as Image[];
  const vars = db().prepare(`SELECT * FROM variants WHERE product_id IN (${ph}) ORDER BY position, id`).all(...ids) as Variant[];
  const cats = new Map((db().prepare("SELECT id, slug, name FROM categories").all() as { id: number; slug: string; name: string }[]).map((c) => [c.id, c]));
  return rows.map((r) => {
    const variants = vars.filter((v) => v.product_id === r.id);
    const sizes = [...new Set(variants.map((v) => v.size).filter(Boolean) as string[])].sort(sortSizes);
    const colours = [...new Set(variants.map((v) => v.colour).filter(Boolean) as string[])];
    const known = variants.filter((v) => v.inventory != null);
    const inventory = known.length ? known.reduce((s, v) => s + (v.inventory ?? 0), 0) : null;
    const available = r.price_minor != null && variants.some((v) => (v.inventory ?? 0) > 0);
    const c = r.category_id ? cats.get(r.category_id) : undefined;
    return {
      ...r, category: c ? { slug: c.slug, name: c.name } : null,
      images: imgs.filter((i) => i.product_id === r.id), variants, sizes, colours, available, inventory,
      flags: JSON.parse(r.review_flags || "[]"),
    };
  });
}

export async function visibleProducts(): Promise<Product[]> {
  const rows = db().prepare(`SELECT p.* FROM products p WHERE ${VISIBLE_SQL} ORDER BY p.created_at DESC`)
    .all({ t: now(), preview: await previewDropId() }) as ProductRow[];
  return hydrate(rows);
}

export type Filters = {
  q?: string; category?: string; collection?: string; brand?: string[]; size?: string[]; colour?: string[];
  min?: number; max?: number; availability?: "in_stock" | "all"; sort?: "newest" | "price_asc" | "price_desc" | "alpha";
  newOnly?: boolean;
};

export function parseFilters(sp: Record<string, string | string[] | undefined>): Filters {
  const arr = (k: string) => { const v = sp[k]; return v == null ? undefined : (Array.isArray(v) ? v : v.split(",")).filter(Boolean); };
  const one = (k: string) => { const v = sp[k]; return Array.isArray(v) ? v[0] : v; };
  const num = (k: string) => { const v = one(k); const n = v ? Number(v) : NaN; return isNaN(n) ? undefined : n; };
  const sort = one("sort");
  return {
    q: one("q")?.trim() || undefined,
    brand: arr("brand"), size: arr("size"), colour: arr("colour"),
    min: num("min"), max: num("max"),
    availability: one("availability") === "in_stock" ? "in_stock" : "all",
    sort: (["newest", "price_asc", "price_desc", "alpha"].includes(sort ?? "") ? sort : "newest") as Filters["sort"],
  };
}

export function applyFilters(list: Product[], f: Filters): Product[] {
  const days = getSettings().new_arrivals_days || 30;
  const newCut = now() - days * 86400000;
  let out = list.filter((p) => {
    if (f.newOnly && p.created_at < newCut) return false;
    if (f.category && p.category?.slug !== f.category) return false;
    if (f.collection) {
      const ok = db().prepare("SELECT 1 FROM product_collections pc JOIN collections c ON c.id = pc.collection_id WHERE pc.product_id = ? AND c.slug = ?").get(p.id, f.collection);
      if (!ok) return false;
    }
    if (f.brand?.length && !f.brand.includes(p.brand ?? "")) return false;
    if (f.size?.length && !p.sizes.some((s) => f.size!.includes(s))) return false;
    if (f.colour?.length && !p.colours.some((c) => f.colour!.includes(c))) return false;
    if (f.min != null && (p.price_minor == null || p.price_minor < f.min * 100)) return false;
    if (f.max != null && (p.price_minor == null || p.price_minor > f.max * 100)) return false;
    if (f.availability === "in_stock" && !p.available) return false;
    if (f.q) {
      const hay = [p.name, p.brand, p.description, p.category?.name, ...p.colours, ...p.variants.map((v) => v.sku)].join(" ").toLowerCase();
      if (!f.q.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  });
  const price = (p: Product) => p.price_minor ?? Number.POSITIVE_INFINITY;
  if (f.sort === "price_asc") out = out.sort((a, b) => price(a) - price(b));
  else if (f.sort === "price_desc") out = out.sort((a, b) => (b.price_minor ?? -1) - (a.price_minor ?? -1));
  else if (f.sort === "alpha") out = out.sort((a, b) => a.name.localeCompare(b.name));
  else out = out.sort((a, b) => b.created_at - a.created_at);
  return out;
}

export function facets(list: Product[]) {
  const count = <T extends string>(vals: T[]) => {
    const m = new Map<T, number>();
    vals.forEach((v) => m.set(v, (m.get(v) ?? 0) + 1));
    return [...m.entries()];
  };
  const prices = list.map((p) => p.price_minor).filter((v): v is number => v != null);
  return {
    brands: count(list.map((p) => p.brand).filter(Boolean) as string[]).sort((a, b) => a[0].localeCompare(b[0])),
    sizes: count(list.flatMap((p) => p.sizes)).sort((a, b) => sortSizes(a[0], b[0])),
    colours: count(list.flatMap((p) => p.colours)).sort((a, b) => a[0].localeCompare(b[0])),
    priceMin: prices.length ? Math.floor(Math.min(...prices) / 100) : null,
    priceMax: prices.length ? Math.ceil(Math.max(...prices) / 100) : null,
  };
}

/** Categories that contain at least one visible product (only these are shown). */
export function categoriesWithProducts(list: Product[]) {
  const counts = new Map<string, number>();
  list.forEach((p) => p.category && counts.set(p.category.slug, (counts.get(p.category.slug) ?? 0) + 1));
  const cats = db().prepare("SELECT slug, name FROM categories WHERE visible = 1 ORDER BY position").all() as { slug: string; name: string }[];
  return cats.filter((c) => counts.has(c.slug)).map((c) => ({ ...c, count: counts.get(c.slug)! }));
}

export async function getVisibleProduct(slug: string): Promise<Product | null> {
  const row = db().prepare(`SELECT p.* FROM products p WHERE p.slug = ? AND ${VISIBLE_SQL}`).get(slug, { t: now(), preview: await previewDropId() }) as ProductRow | undefined;
  return row ? hydrate([row])[0] : null;
}

/** Products from ended/archived drops (the archive). Not purchasable unless also visible. */
export function archivedDrops() {
  const t = now();
  const drops = db().prepare(
    `SELECT * FROM drops WHERE visibility = 'public' AND (status = 'archived' OR status = 'closed' OR (status = 'scheduled' AND closes_at IS NOT NULL AND closes_at <= ?)) ORDER BY opens_at DESC`
  ).all(t) as { id: string; number: number; title: string; slug: string; opens_at: number; closes_at: number | null; artwork_url: string | null; description: string }[];
  return drops.map((d) => ({ ...d, products: dropProducts(d.id) }));
}

export function dropProducts(dropId: string): Product[] {
  const rows = db().prepare(
    "SELECT p.* FROM drop_products dp JOIN products p ON p.id = dp.product_id WHERE dp.drop_id = ? AND p.status != 'draft' ORDER BY dp.position"
  ).all(dropId) as ProductRow[];
  return hydrate(rows);
}

export function getProductById(id: string): Product | null {
  const row = db().prepare("SELECT * FROM products WHERE id = ?").get(id) as ProductRow | undefined;
  return row ? hydrate([row])[0] : null;
}

export function adminListProducts(q?: string): Product[] {
  const rows = (q
    ? db().prepare("SELECT * FROM products WHERE name LIKE ? OR brand LIKE ? OR slug LIKE ? ORDER BY updated_at DESC").all(`%${q}%`, `%${q}%`, `%${q}%`)
    : db().prepare("SELECT * FROM products ORDER BY updated_at DESC").all()) as ProductRow[];
  return hydrate(rows);
}

export function uniqueSlug(base: string, excludeId?: string): string {
  let slug = slugify(base), i = 2;
  while (db().prepare("SELECT 1 FROM products WHERE slug = ? AND id != ?").get(slug, excludeId ?? "")) slug = `${slugify(base)}-${i++}`;
  return slug;
}

export type ProductInput = {
  name: string; brand: string | null; category_id: number | null; description: string | null; technical_details: string | null;
  size_guide: string | null; condition: string | null; currency: string; price_minor: number | null; compare_at_minor: number | null;
  status: ProductRow["status"]; visibility: ProductRow["visibility"]; slug?: string; review_flags?: string[];
};

export function saveProduct(id: string | null, input: ProductInput): string {
  const t = now();
  if (id) {
    const slug = input.slug ? uniqueSlug(input.slug, id) : undefined;
    db().prepare(
      `UPDATE products SET name=?, brand=?, category_id=?, description=?, technical_details=?, size_guide=?, condition=?, currency=?,
       price_minor=?, compare_at_minor=?, status=?, visibility=?, slug=COALESCE(?, slug), review_flags=COALESCE(?, review_flags), updated_at=? WHERE id=?`
    ).run(input.name, input.brand, input.category_id, input.description, input.technical_details, input.size_guide, input.condition,
      input.currency, input.price_minor, input.compare_at_minor, input.status, input.visibility, slug ?? null,
      input.review_flags ? JSON.stringify(input.review_flags) : null, t, id);
    return id;
  }
  const pid = uid();
  db().prepare(
    `INSERT INTO products (id, slug, name, brand, category_id, description, technical_details, size_guide, condition, currency, price_minor,
     compare_at_minor, status, visibility, review_flags, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).run(pid, uniqueSlug(input.slug || `${input.brand ?? ""} ${input.name}`), input.name, input.brand, input.category_id, input.description,
    input.technical_details, input.size_guide, input.condition, input.currency, input.price_minor, input.compare_at_minor, input.status,
    input.visibility, JSON.stringify(input.review_flags ?? []), t, t);
  return pid;
}

export function displaySize(s: string) { return sizeLabel(s); }
