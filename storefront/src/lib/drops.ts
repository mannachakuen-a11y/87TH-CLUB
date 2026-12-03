import "server-only";
import { db, now, uid } from "./db";
import { getSettings, type StoreMode } from "./settings";
import { hasAccessCookie, isAdmin } from "./auth";
import { slugify } from "./format";

export type DropRow = {
  id: string; number: number; title: string; slug: string; description: string; artwork_url: string | null;
  opens_at: number; closes_at: number | null; timezone: string;
  status: "draft" | "scheduled" | "closed" | "archived"; visibility: "public" | "private";
  after_close: "archive" | "keep"; auto_archive: number; archived_at: number | null;
  created_at: number; updated_at: number;
};

/** Customer-facing release state. */
export type DropState = "DRAFT" | "UPCOMING" | "LIVE" | "ENDED" | "CLOSED" | "ARCHIVED";

export function dropState(d: DropRow, t = now()): DropState {
  if (d.status === "archived") return "ARCHIVED";
  if (d.status === "closed") return "CLOSED";
  if (d.status === "draft") return "DRAFT";
  if (t < d.opens_at) return "UPCOMING";
  if (d.closes_at != null && t >= d.closes_at) return "ENDED";
  return "LIVE";
}

/**
 * Persist lifecycle transitions that are due. Called on every store-state read,
 * so the database never depends on a browser countdown to change state.
 */
export function syncDrops(t = now()) {
  const due = db().prepare(
    "SELECT * FROM drops WHERE status = 'scheduled' AND auto_archive = 1 AND closes_at IS NOT NULL AND closes_at <= ?"
  ).all(t) as DropRow[];
  const upd = db().prepare("UPDATE drops SET status = 'archived', archived_at = ?, updated_at = ? WHERE id = ?");
  for (const d of due) upd.run(t, t, d.id);
}

export function listDrops(): (DropRow & { state: DropState; product_count: number })[] {
  syncDrops();
  const rows = db().prepare(
    "SELECT d.*, (SELECT COUNT(*) FROM drop_products dp WHERE dp.drop_id = d.id) AS product_count FROM drops d ORDER BY opens_at DESC"
  ).all() as (DropRow & { product_count: number })[];
  return rows.map((r) => ({ ...r, state: dropState(r) }));
}

export function getDrop(idOrSlug: string): DropRow | undefined {
  return db().prepare("SELECT * FROM drops WHERE id = ? OR slug = ?").get(idOrSlug, idOrSlug) as DropRow | undefined;
}

export function liveDrop(t = now()): DropRow | undefined {
  return db().prepare(
    `SELECT * FROM drops WHERE status = 'scheduled' AND opens_at <= ? AND (closes_at IS NULL OR closes_at > ?)
     ORDER BY opens_at DESC LIMIT 1`
  ).get(t, t) as DropRow | undefined;
}

export function nextDrop(t = now()): DropRow | undefined {
  return db().prepare(
    "SELECT * FROM drops WHERE status = 'scheduled' AND visibility = 'public' AND opens_at > ? ORDER BY opens_at ASC LIMIT 1"
  ).get(t) as DropRow | undefined;
}

export type StoreState = {
  mode: StoreMode;
  open: boolean;              // store open to the public right now
  access: boolean;            // this visitor may browse/purchase (open, admin preview or access code)
  via: "open" | "admin" | "code" | null;
  live: DropRow | null;
  next: DropRow | null;
  serverTime: number;
  accessCodeEnabled: boolean;
};

/** Single source of truth for whether the shop is open. Server-side only. */
export async function getStoreState(): Promise<StoreState> {
  const t = now();
  syncDrops(t);
  const s = getSettings();
  const live = liveDrop(t) ?? null;
  const next = nextDrop(t) ?? null;
  const open = s.store_mode === "open" || (s.store_mode === "scheduled" && !!live);
  let via: StoreState["via"] = open ? "open" : null;
  if (!via && (await isAdmin())) via = "admin";
  if (!via && s.access_code_enabled && (await hasAccessCookie(s.access_code_hash))) via = "code";
  return { mode: s.store_mode, open, access: !!via, via, live, next, serverTime: t, accessCodeEnabled: s.access_code_enabled };
}

export type DropInput = {
  title: string; number: number; description: string; opens_at: number; closes_at: number | null; timezone: string;
  status: DropRow["status"]; visibility: DropRow["visibility"]; after_close: DropRow["after_close"]; auto_archive: boolean;
  artwork_url?: string | null; product_ids: string[];
};

export function saveDrop(id: string | null, input: DropInput): string {
  const t = now();
  const dropId = id ?? uid();
  if (input.closes_at != null && input.closes_at <= input.opens_at) throw new Error("Closing time must be after opening time.");
  db().transaction(() => {
    if (id) {
      db().prepare(
        `UPDATE drops SET title=?, number=?, description=?, opens_at=?, closes_at=?, timezone=?, status=?, visibility=?,
         after_close=?, auto_archive=?, artwork_url=COALESCE(?, artwork_url), archived_at = CASE WHEN ?='archived' THEN COALESCE(archived_at, ?) ELSE NULL END, updated_at=? WHERE id=?`
      ).run(input.title, input.number, input.description, input.opens_at, input.closes_at, input.timezone, input.status, input.visibility,
        input.after_close, input.auto_archive ? 1 : 0, input.artwork_url ?? null, input.status, t, t, id);
    } else {
      let slug = `${String(input.number).padStart(3, "0")}-${slugify(input.title)}`;
      if (db().prepare("SELECT 1 FROM drops WHERE slug = ?").get(slug)) slug += `-${t.toString(36)}`;
      db().prepare(
        `INSERT INTO drops (id, number, title, slug, description, artwork_url, opens_at, closes_at, timezone, status, visibility, after_close, auto_archive, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(dropId, input.number, input.title, slug, input.description, input.artwork_url ?? null, input.opens_at, input.closes_at,
        input.timezone, input.status, input.visibility, input.after_close, input.auto_archive ? 1 : 0, t, t);
    }
    db().prepare("DELETE FROM drop_products WHERE drop_id = ?").run(dropId);
    const ins = db().prepare("INSERT OR IGNORE INTO drop_products (drop_id, product_id, position) VALUES (?, ?, ?)");
    input.product_ids.forEach((pid, i) => ins.run(dropId, pid, i));
  })();
  return dropId;
}

export function setDropStatus(id: string, status: DropRow["status"], extra: { opens_at?: number; closes_at?: number | null } = {}) {
  const t = now();
  const d = getDrop(id);
  if (!d) throw new Error("Drop not found");
  db().prepare(
    `UPDATE drops SET status = ?, opens_at = ?, closes_at = ?, archived_at = CASE WHEN ? = 'archived' THEN ? ELSE NULL END, updated_at = ? WHERE id = ?`
  ).run(status, extra.opens_at ?? d.opens_at, extra.closes_at === undefined ? d.closes_at : extra.closes_at, status, t, t, id);
}

export function nextDropNumber(): number {
  const r = db().prepare("SELECT MAX(number) AS m FROM drops").get() as { m: number | null };
  return (r.m ?? 0) + 1;
}
