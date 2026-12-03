import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { UPLOAD_DIR } from "./db";

const EXT: Record<string, string> = {
  "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif", "image/avif": ".avif", "video/mp4": ".mp4", "image/svg+xml": ".svg",
};

/** Detect image type from magic bytes — never trust the client-supplied type. */
export function sniff(buf: Buffer): string | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "image/webp";
  if (buf.subarray(0, 4).toString() === "GIF8") return "image/gif";
  if (buf.subarray(4, 12).toString().startsWith("ftypavif")) return "image/avif";
  if (buf.subarray(4, 8).toString() === "ftyp") return "video/mp4";
  return null;
}

/** Store bytes under data/uploads/<folder>/<sha>.ext and return the public /media URL. */
export function storeMedia(buf: Buffer, folder: string): string {
  const type = sniff(buf);
  if (!type) throw new Error("Unsupported file type. Upload JPEG, PNG, WebP, GIF, AVIF or MP4.");
  const name = crypto.createHash("sha256").update(buf).digest("hex").slice(0, 32) + EXT[type];
  const dir = path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, folder.replace(/[^a-z0-9-]/gi, ""));
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, name);
  if (!fs.existsSync(file)) fs.writeFileSync(file, buf);
  return `/media/${path.basename(dir)}/${name}`;
}

export async function storeUpload(file: File, folder: string): Promise<string> {
  if (file.size > 20 * 1024 * 1024) throw new Error("File too large (20 MB max).");
  return storeMedia(Buffer.from(await file.arrayBuffer()), folder);
}

export function mediaPath(parts: string[]): { file: string; type: string } | null {
  const rel = parts.join("/");
  if (rel.includes("..")) return null;
  const file = path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, rel);
  if (!file.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(file)) return null;
  const ext = path.extname(file).toLowerCase();
  const type = Object.entries(EXT).find(([, e]) => e === ext)?.[0] ?? "application/octet-stream";
  return { file, type };
}
