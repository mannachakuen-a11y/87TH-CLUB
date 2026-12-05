import "server-only";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { CATEGORY_TAXONOMY, DEFAULT_CITIES } from "./constants";

/**
 * Persistent application database (SQLite, file-backed).
 * Location: $DATA_DIR/87th.sqlite (default ./data).
 * All schema changes are additive migrations so re-running is safe.
 */
export const DATA_DIR = path.resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR || path.join(/*turbopackIgnore: true*/ process.cwd(), "data"));
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

declare global {
  // eslint-disable-next-line no-var
  var __db87: Database.Database | undefined;
}

const MIGRATIONS: string[] = [
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS categories (
     id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
     position INTEGER NOT NULL DEFAULT 0, visible INTEGER NOT NULL DEFAULT 1, keywords TEXT NOT NULL DEFAULT '');
   CREATE TABLE IF NOT EXISTS collections (
     id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE NOT NULL, title TEXT NOT NULL,
     description TEXT NOT NULL DEFAULT '', position INTEGER NOT NULL DEFAULT 0, visible INTEGER NOT NULL DEFAULT 1);
   CREATE TABLE IF NOT EXISTS products (
     id TEXT PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, brand TEXT,
     category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
     description TEXT, technical_details TEXT, size_guide TEXT, condition TEXT,
     currency TEXT NOT NULL DEFAULT 'KES', price_minor INTEGER, compare_at_minor INTEGER,
     status TEXT NOT NULL DEFAULT 'draft', visibility TEXT NOT NULL DEFAULT 'public',
     source_key TEXT UNIQUE, source_sheet TEXT, source_row INTEGER, source_data TEXT,
     review_flags TEXT NOT NULL DEFAULT '[]', shopify_product_id TEXT,
     created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
   CREATE TABLE IF NOT EXISTS product_images (
     id INTEGER PRIMARY KEY AUTOINCREMENT, product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
     url TEXT NOT NULL, alt TEXT, position INTEGER NOT NULL DEFAULT 0, source_url TEXT);
   CREATE TABLE IF NOT EXISTS variants (
     id TEXT PRIMARY KEY, product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
     size TEXT, colour TEXT, sku TEXT, price_minor INTEGER, inventory INTEGER,
     position INTEGER NOT NULL DEFAULT 0, shopify_variant_id TEXT);
   CREATE TABLE IF NOT EXISTS product_collections (
     product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
     collection_id INTEGER NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
     position INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (product_id, collection_id));
   CREATE TABLE IF NOT EXISTS drops (
     id TEXT PRIMARY KEY, number INTEGER NOT NULL, title TEXT NOT NULL, slug TEXT UNIQUE NOT NULL,
     description TEXT NOT NULL DEFAULT '', artwork_url TEXT,
     opens_at INTEGER NOT NULL, closes_at INTEGER, timezone TEXT NOT NULL DEFAULT 'Africa/Nairobi',
     status TEXT NOT NULL DEFAULT 'draft', visibility TEXT NOT NULL DEFAULT 'public',
     after_close TEXT NOT NULL DEFAULT 'archive', auto_archive INTEGER NOT NULL DEFAULT 1,
     archived_at INTEGER, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
   CREATE TABLE IF NOT EXISTS drop_products (
     drop_id TEXT NOT NULL REFERENCES drops(id) ON DELETE CASCADE,
     product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
     position INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (drop_id, product_id));
   CREATE TABLE IF NOT EXISTS users (
     id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT, password_hash TEXT NOT NULL,
     role TEXT NOT NULL DEFAULT 'customer', created_at INTEGER NOT NULL);
   CREATE TABLE IF NOT EXISTS sessions (
     token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL);
   CREATE TABLE IF NOT EXISTS carts (id TEXT PRIMARY KEY, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
   CREATE TABLE IF NOT EXISTS cart_items (
     cart_id TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
     variant_id TEXT NOT NULL REFERENCES variants(id) ON DELETE CASCADE,
     quantity INTEGER NOT NULL, added_at INTEGER NOT NULL, PRIMARY KEY (cart_id, variant_id));
   CREATE TABLE IF NOT EXISTS orders (
     id TEXT PRIMARY KEY, number TEXT, shopify_order_id TEXT UNIQUE, email TEXT, customer_name TEXT,
     financial_status TEXT, fulfillment_status TEXT, currency TEXT, subtotal_minor INTEGER, shipping_minor INTEGER,
     total_minor INTEGER, shipping_address TEXT, shipping_method TEXT, line_items TEXT NOT NULL DEFAULT '[]',
     inventory_applied INTEGER NOT NULL DEFAULT 0, note TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
   CREATE TABLE IF NOT EXISTS import_runs (
     id INTEGER PRIMARY KEY AUTOINCREMENT, source TEXT NOT NULL, started_at INTEGER NOT NULL,
     finished_at INTEGER, ok INTEGER NOT NULL DEFAULT 0, report TEXT NOT NULL DEFAULT '{}');
   CREATE TABLE IF NOT EXISTS newsletter (email TEXT PRIMARY KEY, created_at INTEGER NOT NULL);
   CREATE TABLE IF NOT EXISTS contact_messages (
     id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, email TEXT NOT NULL, subject TEXT, message TEXT NOT NULL, created_at INTEGER NOT NULL);
   CREATE INDEX IF NOT EXISTS idx_products_status ON products(status, visibility);
   CREATE INDEX IF NOT EXISTS idx_variants_product ON variants(product_id);
   CREATE INDEX IF NOT EXISTS idx_images_product ON product_images(product_id, position);
   CREATE INDEX IF NOT EXISTS idx_drops_open ON drops(opens_at);`,
];

function migrate(db: Database.Database) {
  db.exec("CREATE TABLE IF NOT EXISTS _migrations (n INTEGER PRIMARY KEY)");
  const done = new Set((db.prepare("SELECT n FROM _migrations").all() as { n: number }[]).map((r) => r.n));
  MIGRATIONS.forEach((sql, n) => {
    if (done.has(n)) return;
    db.transaction(() => {
      db.exec(sql);
      db.prepare("INSERT INTO _migrations (n) VALUES (?)").run(n);
    })();
  });

  // Category taxonomy (the navigation labels requested by the brand). These are
  // labels only — categories with zero products are never shown to customers.
  const ins = db.prepare("INSERT OR IGNORE INTO categories (slug, name, position, keywords) VALUES (?, ?, ?, ?)");
  CATEGORY_TAXONOMY.forEach((c, i) => ins.run(c.slug, c.name, i, c.keywords.join(",")));

  const setDefault = db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)");
  const defaults: Record<string, unknown> = {
    store_mode: "closed",
    currency: "KES",
    access_code_enabled: false,
    access_code_hash: null,
    announcement: "",
    announcement_enabled: false,
    cities: DEFAULT_CITIES,
    hero_image: null,
    closed_bg_image: null,
    hero_video: null,
    new_arrivals_days: 30,
    low_stock_threshold: 2,
    shipping_note: "",
    returns_note: "",
    instagram_url: "",
    tiktok_url: "",
    contact_email: "",
    featured_product_ids: [],
  };
  for (const [k, v] of Object.entries(defaults)) setDefault.run(k, JSON.stringify(v));
}

export function db(): Database.Database {
  if (globalThis.__db87) return globalThis.__db87;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const conn = new Database(path.join(DATA_DIR, "87th.sqlite"));
  conn.pragma("journal_mode = WAL");
  conn.pragma("foreign_keys = ON");
  conn.pragma("busy_timeout = 5000");
  migrate(conn);
  globalThis.__db87 = conn;
  return conn;
}

export const now = () => Date.now();
export const uid = () => crypto.randomUUID();
