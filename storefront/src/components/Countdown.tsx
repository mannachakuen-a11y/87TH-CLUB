"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

/* Labels exactly as in the brand's password-page design. */
const LABELS = ["DAYE", "HOUSE", "HINE", "SECR"];

/** Display-only countdown. Opening is decided by the server: at zero we ask the
 *  server for its state and refresh; the server re-validates the release time. */
export function Countdown({ target, serverTime }: { target: number | null; serverTime: number }) {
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
  return (
    <div role="timer" aria-live="off" className="cs-type flex flex-col items-center"
      aria-label={left == null ? "Countdown: next drop to be announced" : `${parts[0]} days ${parts[1]} hours ${parts[2]} minutes ${parts[3]} seconds remaining`}>
      <div className="cs-nums tabular-nums" aria-hidden suppressHydrationWarning>{parts.map((p, i) => <span key={i}>{p}</span>)}</div>
      <div className="cs-labels" aria-hidden>{LABELS.map((l) => <span key={l}>{l}</span>)}</div>
      {left === 0 && <p className="cs-err">OPENING…</p>}
    </div>
  );
}
