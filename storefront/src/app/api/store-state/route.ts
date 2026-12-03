import { NextResponse } from "next/server";
import { getStoreState } from "@/lib/drops";

export const dynamic = "force-dynamic";

export async function GET() {
  const s = await getStoreState();
  return NextResponse.json({
    open: s.open, access: s.access, mode: s.mode, serverTime: s.serverTime,
    live: s.live && { number: s.live.number, title: s.live.title, closes_at: s.live.closes_at },
    next: s.next && { number: s.next.number, title: s.next.title, opens_at: s.next.opens_at },
  }, { headers: { "Cache-Control": "no-store" } });
}
