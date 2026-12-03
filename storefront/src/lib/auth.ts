import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db, now, uid } from "./db";

export type User = { id: string; email: string; name: string | null; role: "admin" | "customer" };

const SESSION_COOKIE = "c87_session";
const SESSION_TTL = 1000 * 60 * 60 * 24 * 14;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [alg, s, k] = stored.split("$");
  if (alg !== "scrypt" || !s || !k) return false;
  const expected = Buffer.from(k, "base64");
  const got = crypto.scryptSync(password, Buffer.from(s, "base64"), expected.length, { N: 16384, r: 8, p: 1 });
  return crypto.timingSafeEqual(expected, got);
}

const sha = (t: string) => crypto.createHash("sha256").update(t).digest("hex");

/** Seed/refresh the administrator from ADMIN_EMAIL / ADMIN_PASSWORD (server env only). */
export function ensureAdminFromEnv() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return;
  if (password.length < 10) {
    console.warn("[auth] ADMIN_PASSWORD must be at least 10 characters; admin not seeded.");
    return;
  }
  const existing = db().prepare("SELECT id, password_hash FROM users WHERE email = ?").get(email) as { id: string; password_hash: string } | undefined;
  if (!existing) {
    db().prepare("INSERT INTO users (id, email, name, password_hash, role, created_at) VALUES (?, ?, ?, ?, 'admin', ?)").run(uid(), email, "Administrator", hashPassword(password), now());
  } else if (!verifyPassword(password, existing.password_hash)) {
    db().prepare("UPDATE users SET password_hash = ?, role = 'admin' WHERE id = ?").run(hashPassword(password), existing.id);
  } else {
    db().prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(existing.id);
  }
}

export function adminConfigured(): boolean {
  ensureAdminFromEnv();
  return !!db().prepare("SELECT 1 FROM users WHERE role = 'admin' LIMIT 1").get();
}

export async function createSession(userId: string) {
  const token = crypto.randomBytes(32).toString("base64url");
  db().prepare("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)").run(sha(token), userId, now() + SESSION_TTL, now());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_TTL / 1000,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) db().prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha(token));
  jar.delete(SESSION_COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = db().prepare(
    `SELECT u.id, u.email, u.name, u.role, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`
  ).get(sha(token)) as (User & { expires_at: number }) | undefined;
  if (!row || row.expires_at < now()) return null;
  return { id: row.id, email: row.email, name: row.name, role: row.role };
}

export async function isAdmin(): Promise<boolean> {
  return (await currentUser())?.role === "admin";
}

/** Use at the top of every admin page and server action. */
export async function requireAdmin(): Promise<User> {
  const u = await currentUser();
  if (!u || u.role !== "admin") redirect("/admin/login");
  return u;
}

export function authenticate(email: string, password: string): User | null {
  ensureAdminFromEnv();
  const row = db().prepare("SELECT id, email, name, role, password_hash FROM users WHERE email = ?").get(email.trim().toLowerCase()) as (User & { password_hash: string }) | undefined;
  if (!row || !verifyPassword(password, row.password_hash)) return null;
  return { id: row.id, email: row.email, name: row.name, role: row.role };
}

export function registerCustomer(email: string, password: string, name: string): User {
  const e = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new Error("Enter a valid email address.");
  if (password.length < 8) throw new Error("Password must be at least 8 characters.");
  if (db().prepare("SELECT 1 FROM users WHERE email = ?").get(e)) throw new Error("An account with this email already exists.");
  const id = uid();
  db().prepare("INSERT INTO users (id, email, name, password_hash, role, created_at) VALUES (?, ?, ?, ?, 'customer', ?)").run(id, e, name.trim() || null, hashPassword(password), now());
  return { id, email: e, name: name.trim() || null, role: "customer" };
}

// ── Access code (closed-store early access) ─────────────────────────────────
const ACCESS_COOKIE = "c87_access";
const secret = () => process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || "dev-only-secret-change-me";

export function hashAccessCode(code: string) {
  return crypto.createHmac("sha256", secret()).update(code.trim().toUpperCase()).digest("hex");
}

export async function grantAccessCookie(codeHash: string) {
  const sig = crypto.createHmac("sha256", secret()).update(`access:${codeHash}`).digest("base64url");
  (await cookies()).set(ACCESS_COOKIE, sig, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 3 });
}

export async function hasAccessCookie(codeHash: string | null): Promise<boolean> {
  if (!codeHash) return false;
  const v = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!v) return false;
  const expected = crypto.createHmac("sha256", secret()).update(`access:${codeHash}`).digest("base64url");
  return v.length === expected.length && crypto.timingSafeEqual(Buffer.from(v), Buffer.from(expected));
}
