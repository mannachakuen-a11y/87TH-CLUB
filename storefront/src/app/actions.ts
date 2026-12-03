"use server";
import { db, now } from "@/lib/db";

export async function subscribe(_: unknown, fd: FormData) {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: "Enter a valid email address.", fields: { email } };
  db().prepare("INSERT OR IGNORE INTO newsletter (email, created_at) VALUES (?, ?)").run(email, now());
  return { ok: true, message: "You're on the list." };
}

export async function sendContact(_: unknown, fd: FormData) {
  const email = String(fd.get("email") ?? "").trim();
  const message = String(fd.get("message") ?? "").trim();
  const fields = { name: String(fd.get("name") ?? ""), email, subject: String(fd.get("subject") ?? ""), message };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: "Enter a valid email address.", fields };
  if (message.length < 5) return { ok: false, message: "Please write a message.", fields };
  db().prepare("INSERT INTO contact_messages (name, email, subject, message, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(String(fd.get("name") ?? "").slice(0, 200), email, String(fd.get("subject") ?? "").slice(0, 200), message.slice(0, 5000), now());
  return { ok: true, message: "Message received. We'll reply by email." };
}
