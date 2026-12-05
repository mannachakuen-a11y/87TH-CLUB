import Image from "next/image";
import Link from "next/link";
import { Countdown } from "./Countdown";
import { AccessForm } from "./AccessForm";
import type { City } from "@/lib/constants";
import { tzAbbr } from "@/lib/tz";

type DropLite = { number: number; title: string; opens_at: number; closes_at: number | null; artwork_url: string | null; timezone: string } | null;

const STORY = "A caterpillar spends its life crawling, knowing nothing of what it might become. Then one day, it retreats into its own little world, transforms, and emerges with wings. It was never meant to spend its entire existence crawling.";

function Lock() {
  return (
    <svg viewBox="0 0 22 28" aria-hidden fill="currentColor">
      <path d="M5 11V7.5a6 6 0 0 1 11.6-2.2l-2.3.9A3.5 3.5 0 0 0 7.5 7.5V11H19a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V13a2 2 0 0 1 2-2h2Zm6 6.2a2 2 0 0 0-1 3.7V23h2v-2.1a2 2 0 0 0-1-3.7Z" />
    </svg>
  );
}

/** Password page shown while the store is closed — a clone of the brand's two designs:
 *  black (default) and grey photographic (when a password-page photo or drop artwork is set). */
export function ClosedStore({ drop, serverTime, cities, photo = null, preview = false }: {
  drop: DropLite; serverTime: number; cities: City[]; accessCodeEnabled?: boolean; photo?: string | null; preview?: boolean;
}) {
  const bg = photo ?? drop?.artwork_url ?? null;
  const light = !!bg;
  return (
    <main id="main" className={`cs ${light ? "cs-light" : "cs-dark"}`}>
      {preview && <div className="absolute inset-x-0 top-0 bg-signal px-4 py-1.5 text-center text-[11px] font-medium tracking-[0.1em] text-white">ADMIN PREVIEW — CLOSED STORE</div>}
      {bg && (
        <div className="cs-photo pointer-events-none" aria-hidden>
          <Image src={bg} alt="" fill priority sizes="820px" className="object-contain object-bottom grayscale" />
        </div>
      )}

      <h1 className="flex flex-col items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/brand/87th-club-mark-${light ? "black" : "red"}.png`} alt="" width={506} height={508} className="cs-mark" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/brand/87th-club-logo-${light ? "black" : "red"}.svg`} alt="THE 87TH CLUB" width={265} height={49} className="cs-word" />
      </h1>

      <AccessForm />

      <Countdown target={drop?.opens_at ?? null} serverTime={serverTime} />

      <label htmlFor="access-code" className="cs-pw cs-type">
        {!light && <Lock />}
        <span>Password</span>
      </label>

      {drop && (
        <div className="sr-only">
          <p>Release {String(drop.number).padStart(3, "0")}: {drop.title}</p>
          <ul aria-label="Release time by city">
            {cities.map((c) => (
              <li key={c.name}>
                {c.name} {new Intl.DateTimeFormat("en-GB", { timeZone: c.timeZone, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(drop.opens_at)} {tzAbbr(c.timeZone, drop.opens_at)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="cs-spacer" />

      {light ? (
        <footer className="cs-foot cs-sans">
          <span className="cs-tag">LIFE IS ART. YOU ARE THE ARTIST.</span>
          <nav aria-label="Information">
            <Link href="/about">ABOUT</Link>
            <Link href="/contact">CONTACT</Link>
            <Link href="/shipping">SHIPPING</Link>
            <Link href="/account">ACCOUNT</Link>
          </nav>
        </footer>
      ) : (
        <>
          <p className="cs-story cs-sans">{STORY}</p>
          <footer className="cs-foot cs-sans">© 2026 87TH CLUB</footer>
        </>
      )}
    </main>
  );
}
