import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { listDrops } from "@/lib/drops";
import { dropProducts, visibleProducts } from "@/lib/products";
import { ProductGrid, EmptyState } from "@/components/ProductTile";
import { pad } from "@/lib/format";
import { tzAbbr } from "@/lib/tz";

export const metadata: Metadata = { title: "Drops" };

const fmt = (t: number, tz: string) => `${new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: tz }).format(t).toUpperCase()} ${tzAbbr(tz, t)}`;

export default async function Drops() {
  const drops = listDrops().filter((d) => d.visibility === "public" && (d.state === "LIVE" || d.state === "UPCOMING"));
  const visible = new Set((await visibleProducts()).map((p) => p.id));
  const live = drops.filter((d) => d.state === "LIVE");
  const upcoming = drops.filter((d) => d.state === "UPCOMING").reverse();
  return (
    <div className="mx-auto max-w-[1920px] px-4 pt-6 md:px-6">
      <h1 className="font-display text-[clamp(34px,4.5vw,64px)] leading-[0.85]">DROPS</h1>
      {!drops.length && <div className="mt-8"><EmptyState title="NO ACTIVE RELEASES" body="Nothing is live or scheduled right now."><Link href="/archive" className="btn-ghost">VIEW ARCHIVE</Link></EmptyState></div>}
      {live.map((d) => (
        <section key={d.id} className="mt-10" aria-label={`Release ${d.number}`}>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2 border-b border-ink pb-3">
            <h2 className="font-display text-[clamp(28px,3vw,44px)] leading-none"><span className="text-signal">{pad(d.number)}</span> {d.title} <span className="label align-middle text-signal">● LIVE</span></h2>
            <p className="label text-mute">{d.closes_at ? `CLOSES ${fmt(d.closes_at, d.timezone)}` : "OPEN"}</p>
          </div>
          {d.description && <p className="mb-6 max-w-2xl text-[14px]">{d.description}</p>}
          <ProductGrid products={dropProducts(d.id).filter((p) => visible.has(p.id))} />
        </section>
      ))}
      {upcoming.length > 0 && (
        <section className="mt-16" aria-labelledby="up-h">
          <h2 id="up-h" className="label mb-4 text-mute">UPCOMING</h2>
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {upcoming.map((d) => (
              <li key={d.id} className="relative overflow-hidden bg-ink p-6 text-paper">
                {d.artwork_url && <Image src={d.artwork_url} alt="" fill sizes="33vw" className="object-cover opacity-30 grayscale" />}
                <div className="relative">
                  <p className="font-display text-[64px] leading-none text-signal">{pad(d.number)}</p>
                  <p className="font-display mt-2 text-[26px] leading-none">{d.title}</p>
                  <p className="label mt-4 text-paper/70">{fmt(d.opens_at, d.timezone)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
