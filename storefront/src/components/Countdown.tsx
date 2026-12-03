"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const LABELS = ["DAYS", "HOURS", "MINS", "SECS"];

/** Display-only countdown. Opening is decided by the server: at zero we ask the
 *  server for its state and refresh; the server re-validates the release time. */
export function Countdown({ target, serverTime, tone = "dark" }: { target: number | null; serverTime: number; tone?: "dark" | "light" }) {
  const router = useRouter();
  const offset = useRef<number | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const fired = useRef(false);
  useEffect(() => {
    if (target == null) return;
    offset.current = serverTime - Date.now();
    const tick = () => setNow(Date.now() + (offset.current ?? 0));
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [serverTime, target]);
  const left = now == null || target == null ? null : Math.max(0, target - now);
  useEffect(() => {
    if (left !== 0 || fired.current) return;
    fired.current = true;
    let tries = 0;
    const check = async () => {
      const s = await fetch("/api/store-state", { cache: "no-store" }).then((r) => r.json()).catch(() => null);
      if (s?.open || s?.access) router.refresh();
      else if (tries++ < 20) setTimeout(check, 1500);
    };
    check();
  }, [left, router]);
  const parts = left == null ? ["--", "--", "--", "--"] : [
    Math.floor(left / 86400000), Math.floor(left / 3600000) % 24, Math.floor(left / 60000) % 60, Math.floor(left / 1000) % 60,
  ].map((n) => String(n).padStart(2, "0"));
  const ink = tone === "dark" ? "text-paper" : "text-ink";
  return (
    <div role="timer" aria-live="off" aria-label={left == null ? "Countdown" : `${parts[0]} days ${parts[1]} hours ${parts[2]} minutes ${parts[3]} seconds remaining`}
      className={`font-mono grid grid-cols-4 gap-x-6 text-center text-[15px] tracking-[0.06em] md:gap-x-8 md:text-[17px] ${ink}`}>
      {parts.map((p, i) => <span key={i} className={`tabular-nums ${i === 0 && tone === "dark" ? "text-sand" : ""}`} suppressHydrationWarning>{p}</span>)}
      {LABELS.map((l) => <span key={l} className="mt-2">{l}</span>)}
      {left === 0 && <span className="col-span-4 mt-3 text-signal">OPENING…</span>}
    </div>
  );
}
