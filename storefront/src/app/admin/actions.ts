"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { authenticate, createSession, destroySession, hashAccessCode, requireAdmin } from "@/lib/auth";
import { db, now, uid } from "@/lib/db";
import { saveProduct, type ProductInput } from "@/lib/products";
import { saveDrop, setDropStatus, getDrop } from "@/lib/drops";
import { getSettings, setSettings, type Settings } from "@/lib/settings";
import { storeUpload } from "@/lib/media";
import { zonedToUtc } from "@/lib/tz";
import { slugify } from "@/lib/format";
import { runImport, sheetsFromCsv, sheetsFromXlsx, recordFailedImport, type ImportReport } from "@/lib/importer";
import { fetchSpreadsheet } from "@/lib/google";
import { syncProductToShopify, testShopify } from "@/lib/shopify";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const optStr = (fd: FormData, k: string) => str(fd, k) || null;
const money = (fd: FormData, k: string) => { const v = str(fd, k).replace(/,/g, ""); if (!v) return null; const n = Number(v); if (isNaN(n) || n < 0) throw new Error(`Invalid amount for ${k}`); return Math.round(n * 100); };
const intOrNull = (v: string) => { if (!v.trim()) return null; const n = parseInt(v, 10); return isNaN(n) || n < 0 ? null : n; };

// ── auth ──
export async function adminLogin(_: unknown, fd: FormData) {
  const u = authenticate(str(fd, "email"), String(fd.get("password") ?? ""));
  if (!u || u.role !== "admin") return { error: "Invalid credentials.", email: str(fd, "email") };
  await createSession(u.id);
  redirect("/admin");
}
export async function adminLogout() { await destroySession(); redirect("/admin/login"); }

// ── products ──
export async function saveProductAction(fd: FormData) {
  await requireAdmin();
  const id = optStr(fd, "id");
  const input: ProductInput = {
    name: str(fd, "name"), brand: optStr(fd, "brand"), category_id: intOrNull(str(fd, "category_id")),
    description: optStr(fd, "description"), technical_details: optStr(fd, "technical_details"), size_guide: optStr(fd, "size_guide"),
    condition: optStr(fd, "condition"), currency: (str(fd, "currency") || getSettings().currency).toUpperCase(),
    price_minor: money(fd, "price"), compare_at_minor: money(fd, "compare_at"),
    status: (str(fd, "status") || "draft") as ProductInput["status"], visibility: (str(fd, "visibility") || "public") as ProductInput["visibility"],
    slug: optStr(fd, "slug") ?? undefined,
  };
  if (!input.name) throw new Error("Name is required.");
  const flagsRaw = fd.getAll("flags_keep").map(String);
  if (id) input.review_flags = flagsRaw;
  if (input.status === "active" && input.price_minor == null) throw new Error("A product needs a price before it can be active.");
  const pid = saveProduct(id, input);

  db().transaction(() => {
    // variants
    const ids = fd.getAll("v_id").map(String), sizes = fd.getAll("v_size").map(String), colours = fd.getAll("v_colour").map(String);
    const skus = fd.getAll("v_sku").map(String), inv = fd.getAll("v_inventory").map(String), price = fd.getAll("v_price").map(String), del = new Set(fd.getAll("v_delete").map(String));
    ids.forEach((vid, i) => {
      const row = { size: sizes[i].trim().toUpperCase() || null, colour: colours[i].trim().toUpperCase() || null, sku: skus[i].trim() || null, inventory: intOrNull(inv[i]), price: price[i].trim() ? Math.round(Number(price[i]) * 100) : null };
      if (vid === "new") {
        if (row.size || row.colour || row.sku || row.inventory != null) db().prepare("INSERT INTO variants (id, product_id, size, colour, sku, inventory, price_minor, position) VALUES (?,?,?,?,?,?,?,?)").run(uid(), pid, row.size, row.colour, row.sku, row.inventory, row.price, i);
      } else if (del.has(vid)) db().prepare("DELETE FROM variants WHERE id = ? AND product_id = ?").run(vid, pid);
      else db().prepare("UPDATE variants SET size=?, colour=?, sku=?, inventory=?, price_minor=?, position=? WHERE id=? AND product_id=?").run(row.size, row.colour, row.sku, row.inventory, row.price, i, vid, pid);
    });
    // image order / deletion
    for (const [k, v] of fd.entries()) {
      if (k.startsWith("img_pos_")) db().prepare("UPDATE product_images SET position = ? WHERE id = ? AND product_id = ?").run(Number(v) || 0, Number(k.slice(8)), pid);
      if (k.startsWith("img_alt_")) db().prepare("UPDATE product_images SET alt = ? WHERE id = ? AND product_id = ?").run(String(v) || null, Number(k.slice(8)), pid);
    }
    for (const d of fd.getAll("img_delete")) db().prepare("DELETE FROM product_images WHERE id = ? AND product_id = ?").run(Number(d), pid);
    // collections
    db().prepare("DELETE FROM product_collections WHERE product_id = ?").run(pid);
    for (const c of fd.getAll("collections")) db().prepare("INSERT OR IGNORE INTO product_collections (product_id, collection_id) VALUES (?, ?)").run(pid, Number(c));
    // drops (a product can belong to several drops without being duplicated)
    db().prepare("DELETE FROM drop_products WHERE product_id = ?").run(pid);
    for (const d of fd.getAll("drops")) db().prepare("INSERT OR IGNORE INTO drop_products (drop_id, product_id, position) VALUES (?, ?, 999)").run(String(d), pid);
  })();
  const files = fd.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  let pos = (db().prepare("SELECT COALESCE(MAX(position), -1) AS m FROM product_images WHERE product_id = ?").get(pid) as { m: number }).m;
  for (const f of files) {
    const url = await storeUpload(f, "products");
    db().prepare("INSERT INTO product_images (product_id, url, alt, position) VALUES (?, ?, ?, ?)").run(pid, url, [input.brand, input.name].filter(Boolean).join(" "), ++pos);
  }
  revalidatePath("/", "layout");
  redirect(`/admin/products/${pid}?saved=1`);
}

export async function deleteProductAction(fd: FormData) {
  await requireAdmin();
  db().prepare("DELETE FROM products WHERE id = ?").run(str(fd, "id"));
  revalidatePath("/", "layout");
  redirect("/admin/products");
}

export async function bulkProductAction(fd: FormData) {
  await requireAdmin();
  const ids = fd.getAll("ids").map(String);
  const op = str(fd, "op");
  const st = db().prepare(`UPDATE products SET status = ?, updated_at = ? WHERE id = ? ${op === "active" ? "AND price_minor IS NOT NULL" : ""}`);
  for (const id of ids) {
    if (op === "active" || op === "draft" || op === "archived") st.run(op, now(), id);
    if (op === "feature") { const s = getSettings(); setSettings({ featured_product_ids: [...new Set([...s.featured_product_ids, id])] }); }
    if (op === "unfeature") { const s = getSettings(); setSettings({ featured_product_ids: s.featured_product_ids.filter((x) => x !== id) }); }
  }
  revalidatePath("/", "layout");
}

export async function syncProductAction(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  try { await syncProductToShopify(id, site); } catch (e) { redirect(`/admin/products/${id}?sync_error=${encodeURIComponent((e as Error).message)}`); }
  redirect(`/admin/products/${id}?synced=1`);
}

// ── drops ──
export async function saveDropAction(fd: FormData) {
  await requireAdmin();
  const id = optStr(fd, "id");
  const tz = str(fd, "timezone") || "Africa/Nairobi";
  const opens = str(fd, "opens_local"), closes = str(fd, "closes_local");
  if (!opens) throw new Error("Opening date and time are required.");
  let artwork: string | null = null;
  const file = fd.get("artwork");
  if (file instanceof File && file.size > 0) artwork = await storeUpload(file, "campaign");
  const did = saveDrop(id, {
    title: str(fd, "title").toUpperCase() || "UNTITLED", number: Number(str(fd, "number")) || 1, description: str(fd, "description"),
    opens_at: zonedToUtc(opens, tz), closes_at: closes ? zonedToUtc(closes, tz) : null, timezone: tz,
    status: (str(fd, "status") || "draft") as never, visibility: (str(fd, "visibility") || "public") as never,
    after_close: (str(fd, "after_close") || "archive") as never, auto_archive: fd.get("auto_archive") === "on",
    artwork_url: artwork, product_ids: fd.getAll("product_ids").map(String),
  });
  revalidatePath("/", "layout");
  redirect(`/admin/drops/${did}?saved=1`);
}

export async function dropStatusAction(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id"), op = str(fd, "op");
  const d = getDrop(id);
  if (!d) throw new Error("Drop not found");
  if (op === "schedule") setDropStatus(id, "scheduled");
  if (op === "publish_now") setDropStatus(id, "scheduled", { opens_at: now(), closes_at: d.closes_at && d.closes_at > now() ? d.closes_at : null });
  if (op === "close") setDropStatus(id, "closed", { closes_at: d.closes_at && d.closes_at < now() ? d.closes_at : now() });
  if (op === "archive") setDropStatus(id, "archived");
  if (op === "draft") setDropStatus(id, "draft");
  if (op === "delete") { db().prepare("DELETE FROM drops WHERE id = ?").run(id); revalidatePath("/", "layout"); redirect("/admin/drops"); }
  revalidatePath("/", "layout");
  redirect(`/admin/drops/${id}`);
}

export async function previewDropAction(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  const jar = await cookies();
  if (!id) { jar.delete("c87_preview_drop"); redirect("/admin/drops"); }
  jar.set("c87_preview_drop", id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 });
  redirect("/shop");
}

// ── orders ──
export async function updateOrderAction(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  db().prepare("UPDATE orders SET fulfillment_status = ?, note = ?, updated_at = ? WHERE id = ?").run(str(fd, "fulfillment_status") || null, optStr(fd, "note"), now(), id);
  redirect(`/admin/orders/${id}?saved=1`);
}

// ── import ──
export type ImportState = { report?: ImportReport; error?: string } | null;
export async function importAction(_: ImportState, fd: FormData): Promise<ImportState> {
  await requireAdmin();
  const dryRun = fd.get("dry_run") === "on";
  const sheetRef = str(fd, "sheet");
  const file = fd.get("file");
  const source = sheetRef ? `google:${sheetRef}` : file instanceof File && file.size ? `file:${file.name}` : "";
  try {
    if (sheetRef) {
      const { title, sheets } = await fetchSpreadsheet(sheetRef);
      const report = await runImport(sheets, { source, spreadsheet: title, dryRun });
      revalidatePath("/", "layout");
      return { report };
    }
    if (file instanceof File && file.size) {
      if (file.size > 50 * 1024 * 1024) return { error: "File too large (50 MB max)." };
      const buf = Buffer.from(await file.arrayBuffer());
      const sheets = /\.csv$/i.test(file.name) ? sheetsFromCsv(buf.toString("utf8"), file.name) : await sheetsFromXlsx(buf);
      const report = await runImport(sheets, { source, spreadsheet: file.name, dryRun });
      revalidatePath("/", "layout");
      return { report };
    }
    return { error: "Choose a spreadsheet file or enter a Google Sheets URL/ID." };
  } catch (e) {
    recordFailedImport(source || "unknown", (e as Error).message);
    return { error: (e as Error).message };
  }
}

// ── categories & collections ──
export async function saveCategoriesAction(fd: FormData) {
  await requireAdmin();
  const ids = fd.getAll("cat_id").map(Number);
  db().transaction(() => {
    ids.forEach((id) => {
      db().prepare("UPDATE categories SET name = ?, position = ?, visible = ? WHERE id = ?")
        .run(str(fd, `name_${id}`).toUpperCase(), Number(str(fd, `pos_${id}`)) || 0, fd.get(`vis_${id}`) === "on" ? 1 : 0, id);
    });
    const nn = str(fd, "new_name");
    if (nn) db().prepare("INSERT OR IGNORE INTO categories (slug, name, position) VALUES (?, ?, 999)").run(slugify(nn), nn.toUpperCase());
  })();
  revalidatePath("/", "layout");
}

export async function saveCollectionAction(fd: FormData) {
  await requireAdmin();
  const id = intOrNull(str(fd, "id"));
  const title = str(fd, "title").toUpperCase();
  if (fd.get("delete") === "1" && id) { db().prepare("DELETE FROM collections WHERE id = ?").run(id); revalidatePath("/", "layout"); return; }
  if (!title) return;
  if (id) db().prepare("UPDATE collections SET title = ?, description = ?, visible = ? WHERE id = ?").run(title, str(fd, "description"), fd.get("visible") === "on" ? 1 : 0, id);
  else db().prepare("INSERT OR IGNORE INTO collections (slug, title, description) VALUES (?, ?, ?)").run(slugify(title), title, str(fd, "description"));
  revalidatePath("/", "layout");
}

// ── settings ──
export async function saveSettingsAction(fd: FormData) {
  await requireAdmin();
  const patch: Partial<Settings> = {
    store_mode: (str(fd, "store_mode") || "closed") as Settings["store_mode"],
    currency: (str(fd, "currency") || "KES").toUpperCase().slice(0, 3),
    announcement: str(fd, "announcement"), announcement_enabled: fd.get("announcement_enabled") === "on",
    access_code_enabled: fd.get("access_code_enabled") === "on",
    new_arrivals_days: Math.max(1, Number(str(fd, "new_arrivals_days")) || 30),
    low_stock_threshold: Math.max(0, Number(str(fd, "low_stock_threshold")) || 2),
    shipping_note: str(fd, "shipping_note"), returns_note: str(fd, "returns_note"),
    instagram_url: str(fd, "instagram_url"), tiktok_url: str(fd, "tiktok_url"), contact_email: str(fd, "contact_email"),
  };
  const code = str(fd, "access_code");
  if (code) { if (code.length < 4) throw new Error("Access code must be at least 4 characters."); patch.access_code_hash = hashAccessCode(code); }
  if (patch.access_code_enabled && !code && !getSettings().access_code_hash) throw new Error("Set an access code before enabling it.");
  const cities = str(fd, "cities");
  if (cities) {
    const parsed = JSON.parse(cities);
    if (!Array.isArray(parsed) || !parsed.every((c) => c.name && c.timeZone && typeof c.lat === "number" && typeof c.lng === "number")) throw new Error("Cities must be a JSON list of {name, timeZone, lat, lng}.");
    for (const c of parsed) new Intl.DateTimeFormat("en", { timeZone: c.timeZone }); // throws on an invalid IANA zone
    patch.cities = parsed;
  }
  const hero = fd.get("hero_image");
  if (hero instanceof File && hero.size) patch.hero_image = await storeUpload(hero, "campaign");
  if (fd.get("hero_clear") === "on") patch.hero_image = null;
  const closedBg = fd.get("closed_bg_image");
  if (closedBg instanceof File && closedBg.size) patch.closed_bg_image = await storeUpload(closedBg, "campaign");
  if (fd.get("closed_bg_clear") === "on") patch.closed_bg_image = null;
  const video = fd.get("hero_video");
  if (video instanceof File && video.size) patch.hero_video = await storeUpload(video, "campaign");
  if (fd.get("video_clear") === "on") patch.hero_video = null;
  setSettings(patch);
  revalidatePath("/", "layout");
  redirect("/admin/settings?saved=1");
}

export async function testShopifyAction() {
  await requireAdmin();
  const r = await testShopify();
  redirect(`/admin/settings?shopify=${encodeURIComponent(JSON.stringify(r))}`);
}
