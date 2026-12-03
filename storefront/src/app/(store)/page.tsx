import Image from "next/image";
import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { getStoreState } from "@/lib/drops";
import { dropProducts, visibleProducts, applyFilters } from "@/lib/products";
import { ProductGrid } from "@/components/ProductTile";
import { pad } from "@/lib/format";

export default async function Home() {
  const s = getSettings();
  const state = await getStoreState();
  const all = await visibleProducts();
  const byId = new Map(all.map((p) => [p.id, p]));
  const featured = (s.featured_product_ids.map((id) => byId.get(id)).filter(Boolean) as typeof all).slice(0, 6);
  const newArrivals = applyFilters(all, { newOnly: true, sort: "newest" }).slice(0, 6);
  const live = state.live;
  const liveProducts = live ? dropProducts(live.id).filter((p) => byId.has(p.id)).slice(0, 12) : [];
  const hero = s.hero_image ?? live?.artwork_url ?? null;

  return (
    <>
      <section className={`relative flex min-h-[calc(100dvh-56px)] items-end overflow-hidden ${hero ? "bg-ink" : "grain bg-ink"} text-white`}>
        {s.hero_video ? (
          <video src={s.hero_video} autoPlay muted loop playsInline className="absolute inset-0 h-full w-full object-cover" poster={hero ?? undefined} />
        ) : hero ? (
          <Image src={hero} alt="THE 87TH CLUB campaign" fill priority sizes="100vw" className="object-cover" />
        ) : null}
        {(hero || s.hero_video) && <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/0" />}
        <div className="relative z-10 w-full px-4 pb-10 md:px-6 md:pb-14">
          <h1 className="font-display text-[clamp(64px,15vw,260px)] leading-[0.8]">LIFE IS ART<span className="text-signal">.</span></h1>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <p className="font-display text-[clamp(20px,2.6vw,40px)] leading-none">YOU ARE THE ARTIST.</p>
            <Link href="/shop" className="label border-b border-white pb-0.5 hover:border-signal">SHOP NOW</Link>
          </div>
        </div>
      </section>

      {live && (
        <section className="mx-auto max-w-[1920px] px-4 pt-16 md:px-6" aria-labelledby="drop-h">
          <div className="mb-6 flex items-end justify-between border-b border-line pb-3">
            <h2 id="drop-h" className="font-display text-[28px] leading-none">RELEASE <span className="text-signal">{pad(live.number)}</span> — {live.title}</h2>
            <Link href="/drops" className="label hover:text-mute">VIEW DROP</Link>
          </div>
          {liveProducts.length ? <ProductGrid products={liveProducts} /> : <p className="text-mute">Products for this release are being finalised.</p>}
        </section>
      )}

      {featured.length > 0 && (
        <section className="mx-auto max-w-[1920px] px-4 pt-16 md:px-6" aria-labelledby="feat-h">
          <div className="mb-6 flex items-end justify-between border-b border-line pb-3">
            <h2 id="feat-h" className="font-display text-[28px] leading-none">SELECTED</h2>
            <Link href="/shop" className="label hover:text-mute">SHOP ALL</Link>
          </div>
          <ProductGrid products={featured} />
        </section>
      )}

      <section className="mx-auto max-w-[1920px] px-4 pt-16 md:px-6" aria-labelledby="new-h">
        <div className="mb-6 flex items-end justify-between border-b border-line pb-3">
          <h2 id="new-h" className="font-display text-[28px] leading-none">NEW ARRIVALS</h2>
          <Link href="/new-arrivals" className="label hover:text-mute">VIEW ALL</Link>
        </div>
        {newArrivals.length ? <ProductGrid products={newArrivals} /> : (
          <p className="py-10 text-mute">The catalogue is being prepared. New pieces will appear here as they are added.</p>
        )}
      </section>

      <section className="mx-auto mt-24 max-w-[1920px] px-4 md:px-6" aria-label="Philosophy">
        <div className="grid gap-10 border-t border-ink pt-10 md:grid-cols-[1fr_1fr]">
          <p className="font-display text-[clamp(40px,6vw,96px)] leading-[0.85]">
            LIFE IS ART.<br />YOU ARE THE ARTIST.<br /><span className="text-mute">MAKE SOMETHING BEAUTIFUL OF IT.</span>
          </p>
          <div className="max-w-md self-end text-[14px] leading-relaxed">
            <p>We do not believe in perfect. We believe in real. In raw. In the way a worn-in jacket tells a story no new one can.
              Style is not something you buy — it is something you build, one decision at a time.</p>
            <p className="mt-4">Style is not a uniform. It is a language. Speak yours.</p>
            <Link href="/about" className="label link-u mt-6 inline-block">THE CLUB</Link>
          </div>
        </div>
      </section>
    </>
  );
}
