"use client";
import { useEffect, useState } from "react";
import type { City } from "@/lib/constants";
import { fmtCoord, tzAbbr } from "@/lib/tz";

const time = (t: number, tz: string, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, hourCycle: "h23", ...opts }).format(t).toUpperCase();

export function CityClocks({ cities, release }: { cities: City[]; release: number }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  return (
    <section aria-label="Global release times" className="grid grid-cols-2 gap-px border-y border-paper/15 bg-paper/15 md:grid-cols-4">
      {cities.map((c) => (
        <div key={c.name} className="bg-ink px-3 py-4 md:px-4">
          <p className="font-display text-[22px] leading-none">{c.name}</p>
          <p className="mt-1 text-[10px] tracking-[0.06em] text-paper/45">{fmtCoord(c.lat, c.lng)}</p>
          <p className="mt-3 font-display text-[28px] leading-none tabular-nums" suppressHydrationWarning>
            {now == null ? "--:--:--" : time(now, c.timeZone, { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
            <span className="ml-2 align-top text-[11px] font-sans font-medium tracking-[0.08em] text-paper/60">{tzAbbr(c.timeZone, now ?? release)}</span>
          </p>
          <p className="label mt-2 text-[10px] text-paper/50" suppressHydrationWarning>
            RELEASE <span className="text-paper">{time(release, c.timeZone, { weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
          </p>
        </div>
      ))}
    </section>
  );
}
