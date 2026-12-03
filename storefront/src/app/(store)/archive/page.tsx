import type { Metadata } from "next";
import { archivedDrops } from "@/lib/products";
import { ProductGrid, EmptyState } from "@/components/ProductTile";
import { pad } from "@/lib/format";

export const metadata: Metadata = { title: "Archive" };

export default function Archive() {
  const drops = archivedDrops();
  return (
    <div className="mx-auto max-w-[1920px] px-4 pt-6 md:px-6">
      <h1 className="font-display text-[clamp(34px,4.5vw,64px)] leading-[0.85]">ARCHIVE</h1>
      <p className="label mt-2 text-mute">PREVIOUS RELEASES</p>
      {!drops.length && <div className="mt-8"><EmptyState title="THE ARCHIVE IS EMPTY" body="Completed releases are kept here." /></div>}
      {drops.map((d) => (
        <section key={d.id} className="mt-12" aria-label={`Release ${d.number}`}>
          <div className="mb-5 flex items-end justify-between border-b border-line pb-3">
            <h2 className="font-display text-[28px] leading-none"><span className="text-signal">{pad(d.number)}</span> {d.title}</h2>
            <p className="label text-mute">{new Date(d.opens_at).toLocaleDateString("en-GB", { month: "short", year: "numeric" }).toUpperCase()}</p>
          </div>
          {d.products.length ? <ProductGrid products={d.products} archived /> : <p className="text-mute">No products recorded for this release.</p>}
        </section>
      ))}
    </div>
  );
}
