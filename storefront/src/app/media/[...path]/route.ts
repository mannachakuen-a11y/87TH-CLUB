import fs from "node:fs";
import { NextResponse } from "next/server";
import { mediaPath } from "@/lib/media";

export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const m = mediaPath((await params).path);
  if (!m) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(fs.readFileSync(m.file), {
    headers: { "Content-Type": m.type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
