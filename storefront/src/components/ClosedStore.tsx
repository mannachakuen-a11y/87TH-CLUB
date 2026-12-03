import Image from "next/image";
import Link from "next/link";
import { Emblem, Wordmark } from "./Logo";
import { Countdown } from "./Countdown";
import { CityClocks } from "./CityClocks";
import { AccessForm } from "./AccessForm";
import type { City } from "@/lib/constants";
import { pad } from "@/lib/format";
import { tzAbbr } from "@/lib/tz";

type DropLite = { number: number; title: string; opens_at: number; closes_at: number | null; artwork_url: string | null; timezone: string } | null;

export function ClosedStore({ drop, serverTime, cities, accessCodeEnabled, preview = false }: {
  drop: DropLite; serverTime: number; cities: City[]; accessCodeEnabled: boolean; preview?: boolean;
}) {
  const release = drop ? pad(drop.number) : null;
  const when = drop
    ? new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: drop.timezone }).format(drop.opens_at).toUpperCase() + " " + tzAbbr(drop.timezone, drop.opens_at)
    : null;
  return (
    <main id="main" className="grain relative min-h-dvh overflow-hidden bg-ink text-paper">
      {preview && <div className="relative z-20 bg-signal px-4 py-1.5 text-center text-[11px] font-medium tracking-[0.1em] text-white">ADMIN PREVIEW — CLOSED STORE</div>}
      {drop?.artwork_url && (
        <div className="absolute inset-0 opacity-35">
          <Image src={drop.artwork_url} alt="" fill priority sizes="100vw" className="object-cover grayscale" />
          <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/40 to-ink" />
        </div>
      )}
      <div className="relative z-10 mx-auto flex min-h-dvh max-w-[1600px] flex-col px-5 py-6 md:px-10 md:py-8">
        <header className="flex items-center justify-between">
          <Emblem size={36} />
          <Wordmark variant="white" height={14} />
        </header>

        <section className="flex flex-1 flex-col justify-center py-14" aria-labelledby="release-h">
          <p className="label text-paper/60">THE 87TH CLUB</p>
          <h1 id="release-h" className="font-display mt-3 text-[clamp(48px,11vw,180px)] leading-[0.82]">
            {release ? <>GLOBAL RELEASE <span className="text-signal">{release}</span></> : <>THE STORE IS CLOSED</>}
          </h1>
          {drop && <p className="font-display mt-3 text-[clamp(20px,3vw,40px)] leading-none text-paper/80">{drop.title}</p>}
          <p className="label mt-8 text-paper">ACCESS CURRENTLY RESTRICTED.</p>

          {drop ? (
            <div className="mt-10">
              <p className="label text-paper/60">NEXT TRANSMISSION:</p>
              <p className="label mt-1 text-paper">{when}</p>
              <Countdown target={drop.opens_at} serverTime={serverTime} />
              <p className="label mt-6 text-paper">ACCESS WILL BE GRANTED.</p>
            </div>
          ) : (
            <p className="mt-10 max-w-md text-paper/70">No release is scheduled yet. Follow the Club for the next transmission.</p>
          )}

          {accessCodeEnabled && <div className="mt-10 max-w-sm"><AccessForm /></div>}
        </section>

        {drop && <CityClocks cities={cities} release={drop.opens_at} />}

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-paper/15 pt-4 text-[11px] text-paper/50">
          <span className="tracking-[0.1em] uppercase">Life is art. You are the artist.</span>
          <nav className="flex gap-4" aria-label="Information">
            <Link href="/about" className="hover:text-paper">ABOUT</Link>
            <Link href="/contact" className="hover:text-paper">CONTACT</Link>
            <Link href="/shipping" className="hover:text-paper">SHIPPING</Link>
            <Link href="/account" className="hover:text-paper">ACCOUNT</Link>
          </nav>
        </footer>
      </div>
    </main>
  );
}
