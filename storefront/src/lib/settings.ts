import "server-only";
import crypto from "node:crypto";
import { db } from "./db";
import type { City } from "./constants";

export type StoreMode = "open" | "closed" | "scheduled";

export type Settings = {
  store_mode: StoreMode;
  currency: string;
  access_code_enabled: boolean;
  access_code_hash: string | null;
  announcement: string;
  announcement_enabled: boolean;
  cities: City[];
  hero_image: string | null;
  closed_bg_image: string | null;
  hero_video: string | null;
  new_arrivals_days: number;
  low_stock_threshold: number;
  shipping_note: string;
  returns_note: string;
  instagram_url: string;
  tiktok_url: string;
  contact_email: string;
  featured_product_ids: string[];
};

export function getSettings(): Settings {
  const rows = db().prepare("SELECT key, value FROM settings").all() as { key: string; value: string }[];
  const out: Record<string, unknown> = {};
  for (const r of rows) out[r.key] = JSON.parse(r.value);
  // ACCESS_CODE (server env) provides a default password when none is set in Admin.
  // Must hash exactly like hashAccessCode() in auth.ts.
  const envCode = process.env.ACCESS_CODE?.trim();
  if (envCode && !out.access_code_hash) {
    const secret = process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || "dev-only-secret-change-me";
    out.access_code_enabled = true;
    out.access_code_hash = crypto.createHmac("sha256", secret).update(envCode.toUpperCase()).digest("hex");
  }
  return out as Settings;
}

export function setSettings(patch: Partial<Settings>) {
  const stmt = db().prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value");
  db().transaction(() => {
    for (const [k, v] of Object.entries(patch)) stmt.run(k, JSON.stringify(v ?? null));
  })();
}
