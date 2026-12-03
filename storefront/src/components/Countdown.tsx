"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

/** Display-only countdown. Opening is decided by the server: at zero we ask the
 *  server for its state and refresh; the server re-validates the release time. */
export function Countdown({ target, serverTime }: { target: number; serverTime: number }) {
  const router = useRouter();
  const offset = useRef<number | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const fired = useRef(false);
  useEffect(() => {
    offset.current = serverTime - Date.now();
    const tick = () => setNow(Date.now() + (offset.current ?? 0));
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [serverTime]);
  const left = now == null ? null : Math.max(0, target - now);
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
  return (
    <div className="mt-4" role="timer" aria-live="off" aria-label={left == null ? "Countdown" : `${parts[0]} days ${parts[1]} hours ${parts[2]} minutes ${parts[3]} seconds remaining`}>
      <div className="flex items-start gap-[0.12em] font-display text-[clamp(56px,13vw,200px)] leading-[0.8] tabular-nums">
        {parts.map((p, i) => (
          <div key={i} className="flex items-start">
            <div className="flex flex-col">
              <span className={i === 3 ? "text-signal" : ""}>{p}</span>
              <span className="label mt-2 font-sans text-[10px] font-medium leading-none text-paper/50" style={{ fontStretch: "100%" }}>{["DAYS", "HRS", "MIN", "SEC"][i]}</span>
            </div>
            {i < 3 && <span className="text-paper/30">:</span>}
          </div>
        ))}
      </div>
      {left === 0 && <p className="label mt-4 text-signal">OPENING…</p>}
    </div>
  );
}
