import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getVisibleProduct, visibleProducts, availabilityOf } from "@/lib/products";
import { getStoreState } from "@/lib/drops";
import { getSettings } from "@/lib/settings";
import { formatMoney, sizeLabel } from "@/lib/format";
import { Gallery } from "@/components/Gallery";
import { AddToCart } from "@/components/AddToCart";
import { ProductGrid } from "@/components/ProductTile";
import { JsonLd } from "@/components/JsonLd";

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await getVisibleProduct((await params).slug);
  if (!p) return { title: "Not found" };
  const title = [p.brand, p.name].filter(Boolean).join(" — ");
  return {
    title, description: p.description?.slice(0, 160) ?? `${title}. ${formatMoney(p.price_minor, p.currency)}.`,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: { title, images: p.images.slice(0, 1).map((i) => i.url) },
  };
}

function Section({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details className="group border-t border-line" open={open}>
      <summary className="label flex items-center justify-between py-3.5">
        {title}<span className="text-[15px] leading-none font-light transition group-open:rotate-45" aria-hidden>+</span>
      </summary>
      <div className="prose-87 pb-5 text-[13px] leading-relaxed whitespace-pre-line">{children}</div>
    </details>
  );
}

export default async function ProductPage({ params }: P) {
  const { slug } = await params;
  const p = await getVisibleProduct(slug);
  if (!p) notFound();
  const state = await getStoreState();
  const s = getSettings();
  const av = availabilityOf(p);
  const related = (await visibleProducts()).filter((x) => x.id !== p.id && x.category?.slug === p.category?.slug && p.category).slice(0, 6);
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  return (
    <div className="mx-auto max-w-[1920px] px-4 pt-4 md:px-6">
      <nav aria-label="Breadcrumb" className="label mb-4 text-[10px] text-mute">
        <Link href="/shop" className="hover:text-ink">SHOP</Link>
        {p.category && <> / <Link href={`/collections/${p.category.slug}`} className="hover:text-ink">{p.category.name}</Link></>}
        {" / "}<span className="text-ink">{p.name}</span>
      </nav>

      <div className="grid gap-8 md:grid-cols-[minmax(0,62fr)_minmax(0,38fr)] lg:gap-14">
        <Gallery images={p.images.map((i) => ({ url: i.url, alt: i.alt }))} name={p.name} />

        <div className="md:sticky md:top-20 md:self-start md:pr-4 lg:pr-[6%]">
          {p.brand && <p className="label text-mute">{p.brand}</p>}
          <h1 className="font-display mt-1 text-[clamp(30px,3.2vw,46px)] leading-[0.9]">{p.name}</h1>
          {p.colours.length === 1 && <p className="label mt-2">{p.colours[0]}</p>}
          <p className="mt-4 text-[16px]">{formatMoney(p.price_minor, p.currency)}
            {p.compare_at_minor && p.compare_at_minor > (p.price_minor ?? 0) && <s className="ml-3 text-mute">{formatMoney(p.compare_at_minor, p.currency)}</s>}
          </p>
          {p.condition && <p className="label mt-2 text-mute">CONDITION: <span className="text-ink">{p.condition}</span></p>}

          <div className="mt-7">
            <AddToCart
              variants={p.variants.map((v) => ({ id: v.id, size: v.size, colour: v.colour, inventory: v.inventory }))}
              sizes={p.sizes} colours={p.colours} priced={p.price_minor != null}
              canBuy={state.access} stockKnown={p.variants.some((v) => v.inventory != null)}
              closedReason="STORE CLOSED"
            />
          </div>

          <div className="mt-8 border-b border-line">
            <Section title="DESCRIPTION" open>
              {p.description ?? <span className="text-mute">{[p.brand, p.name].filter(Boolean).join(" ")}{p.colours.length ? ` in ${p.colours.join(", ").toLowerCase()}` : ""}. Full description to follow.</span>}
            </Section>
            <Section title="TECHNICAL DETAILS">
              {p.technical_details ?? <span className="text-mute">Specifications have not been supplied yet.</span>}
              {p.variants.some((v) => v.sku) && <p className="mt-2 text-mute">SKU: {[...new Set(p.variants.map((v) => v.sku).filter(Boolean))].join(", ")}</p>}
            </Section>
            <Section title="SIZE GUIDE">
              {p.size_guide ?? (p.sizes.length ? <>Available sizes: {p.sizes.map(sizeLabel).join(", ")}. Measurements to follow — <Link href="/contact" className="link-u">contact us</Link> for exact garment measurements.</> : "One size.")}
            </Section>
            <Section title="SHIPPING & RETURNS">
              {s.shipping_note || "Shipping options and rates are shown at checkout."}{"\n"}
              <Link href="/shipping" className="link-u">Shipping policy</Link> · <Link href="/returns" className="link-u">Returns policy</Link>
            </Section>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20" aria-labelledby="rel-h">
          <h2 id="rel-h" className="font-display mb-5 border-b border-line pb-3 text-[24px] leading-none">MORE {p.category?.name}</h2>
          <ProductGrid products={related} />
        </section>
      )}

      <JsonLd data={{
        "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.variants[0]?.sku ?? undefined,
        brand: p.brand ? { "@type": "Brand", name: p.brand } : undefined, description: p.description ?? undefined,
        image: p.images.map((i) => (i.url.startsWith("http") ? i.url : `${site}${i.url}`)),
        ...(p.price_minor != null ? { offers: { "@type": "Offer", url: `${site}/products/${p.slug}`, priceCurrency: p.currency, price: (p.price_minor / 100).toFixed(2),
          availability: av === "in_stock" ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" } } : {}),
      }} />
    </div>
  );
}
