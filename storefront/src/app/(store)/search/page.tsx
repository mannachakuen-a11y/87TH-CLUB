import type { Metadata } from "next";
import { CatalogueView } from "@/components/CatalogueView";
import { parseFilters } from "@/lib/products";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const f = parseFilters(sp);
  return (
    <>
      <form action="/search" method="get" role="search" className="mx-auto max-w-[1920px] px-4 pt-8 md:px-6">
        <label htmlFor="q" className="label text-mute">SEARCH</label>
        <input id="q" name="q" defaultValue={f.q} autoFocus placeholder="Product, brand, colour…"
          className="font-display mt-1 w-full border-b border-ink bg-transparent py-2 text-[clamp(32px,5vw,64px)] leading-none outline-none placeholder:text-line" />
      </form>
      {f.q ? (
        <CatalogueView title={`“${f.q}”`} base={{ q: f.q }} filters={f} active="all" keep={{ q: f.q }} />
      ) : (
        <p className="mx-auto max-w-[1920px] px-4 pt-8 text-mute md:px-6">Type a product name, brand or colour and press enter.</p>
      )}
    </>
  );
}
