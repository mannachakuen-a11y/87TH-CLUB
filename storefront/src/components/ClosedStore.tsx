import Image from "next/image";
import Link from "next/link";
import { LockOpen } from "lucide-react";
import { Countdown } from "./Countdown";
import { AccessForm } from "./AccessForm";
import type { City } from "@/lib/constants";
import { tzAbbr } from "@/lib/tz";

type DropLite = { number: number; title: string; opens_at: number; closes_at: number | null; artwork_url: string | null; timezone: string } | null;

const STORY = "A caterpillar spends its life crawling, knowing nothing of what it might become. Then one day, it retreats into its own little world, transforms, and emerges with wings. It was never meant to spend its entire existence crawling.";

/** Password / countdown page shown while the store is closed.
 *  Dark by default; switches to the grey photographic variant when the drop has campaign artwork. */
export function ClosedStore({ drop, serverTime, cities, accessCodeEnabled, preview = false }: {
  drop: DropLite; serverTime: number; cities: City[]; accessCodeEnabled: boolean; preview?: boolean;
}) {
  const light = !!drop?.artwork_url;
  const tone = light ? "light" : "dark";
  const fg = light ? "text-ink" : "text-paper";
  const when = drop
    ? new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: drop.timezone }).format(drop.opens_at).toUpperCase() + " " + tzAbbr(drop.timezone, drop.opens_at)
    : null;
  return (
    <main id="main" className={`grain relative min-h-dvh overflow-hidden ${light ? "bg-[#a8a8a8]" : "bg-ink"} ${fg}`}>
      {preview && <div className="relative z-20 bg-signal px-4 py-1.5 text-center text-[11px] font-medium tracking-[0.1em] text-white">ADMIN PREVIEW — CLOSED STORE</div>}
      {light && drop?.artwork_url && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 top-[34%] mx-auto max-w-[760px]">
          <Image src={drop.artwork_url} alt="" fill priority sizes="760px" className="object-contain object-bottom grayscale" />
        </div>
      )}
      <div className="relative z-10 mx-auto flex min-h-dvh max-w-[1600px] flex-col items-center px-5 pt-[14vh] pb-6 md:px-12">
        <h1 className="flex flex-col items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/brand/87th-club-mark-${light ? "black" : "red"}.png`} alt="" width={126} height={126} className="h-[92px] w-auto md:h-[126px]" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/brand/87th-club-logo-${light ? "black" : "red"}.svg`} alt="THE 87TH CLUB" width={146} height={27} className="h-[22px] w-auto md:h-[30px]" />
        </h1>

        <div className="mt-14 w-full max-w-[700px] md:mt-[110px]">
          {accessCodeEnabled
            ? <AccessForm tone={tone} />
            : <p className="font-mono text-center text-[15px] tracking-[0.08em]">ACCESS CURRENTLY RESTRICTED.</p>}
        </div>

        <div className="mt-14 md:mt-[120px]">
          <Countdown target={drop?.opens_at ?? null} serverTime={serverTime} tone={tone} />
        </div>
        <p className="font-mono mt-4 text-center text-[12px] tracking-[0.06em] opacity-70">
          {drop ? <>RELEASE {String(drop.number).padStart(3, "0")} · {when}</> : "NEXT DROP TBA"}
        </p>

        {accessCodeEnabled && (
          <label htmlFor="access-code" className={`font-mono mt-8 flex cursor-pointer items-center gap-8 text-[17px] md:text-[20px] ${light ? "text-ink/70" : "text-signal"}`}>
            <LockOpen aria-hidden size={22} strokeWidth={2.5} /> Password
          </label>
        )}

        {drop && cities.length > 0 && (
          <ul className="font-mono mt-10 flex max-w-[900px] flex-wrap justify-center gap-x-6 gap-y-1 text-[11px] tracking-[0.06em] opacity-60" aria-label="Release time by city">
            {cities.map((c) => (
              <li key={c.name} suppressHydrationWarning>
                {c.name.toUpperCase()} {new Intl.DateTimeFormat("en-GB", { timeZone: c.timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(drop.opens_at)} {tzAbbr(c.timeZone, drop.opens_at)}
              </li>
            ))}
          </ul>
        )}

        <div className="flex-1" />

        {!light && (
          <p className="mt-16 w-full max-w-[985px] bg-[#f2f2f2] px-3 py-2.5 text-[15px] leading-snug text-ink md:text-[19px]">{STORY}</p>
        )}

        <footer className={`mt-8 flex w-full flex-wrap items-center justify-between gap-3 pt-4 text-[11px] md:text-[13px] ${light ? "border-t border-ink/20" : ""}`}>
          <span className={light ? "tracking-[0.12em] uppercase" : "text-paper/55 text-[14px] md:text-[18px]"}>{light ? "Life is art. You are the artist." : "© 2026 87TH CLUB"}</span>
          <nav className={`flex gap-4 tracking-[0.04em] ${light ? "" : "text-paper/55"}`} aria-label="Information">
            <Link href="/about" className="hover:opacity-100">ABOUT</Link>
            <Link href="/contact">CONTACT</Link>
            <Link href="/shipping">SHIPPING</Link>
            <Link href="/account">ACCOUNT</Link>
          </nav>
        </footer>
      </div>
    </main>
  );
}
