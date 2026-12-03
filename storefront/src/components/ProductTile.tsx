import Link from "next/link";
import Image from "next/image";
import { availabilityOf, type Product } from "@/lib/products";
import { formatMoney } from "@/lib/format";

export function ProductTile({ p, priority = false, archived = false }: { p: Product; priority?: boolean; archived?: boolean }) {
  const [a, b] = p.images;
  const av = archived ? "archived" : availabilityOf(p);
  const Wrapper = archived ? "div" : Link;
  return (
    <Wrapper href={`/products/${p.slug}`} className="group block" {...(archived ? {} : { "aria-label": `${p.brand ?? ""} ${p.name}`.trim() })}>
      <div className="relative aspect-[4/5] overflow-hidden bg-white">
        {a ? (
          <>
            <Image src={a.url} alt={a.alt ?? p.name} fill sizes="(min-width:1536px) 16vw, (min-width:1024px) 25vw, (min-width:768px) 33vw, 50vw"
              className={`object-contain p-[6%] transition-opacity duration-300 ${b ? "group-hover:opacity-0" : ""}`} priority={priority} />
            {b && <Image src={b.url} alt="" fill sizes="(min-width:1536px) 16vw, 25vw" className="object-contain p-[6%] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />}
          </>
        ) : (
          <div className="flex h-full items-center justify-center bg-paper"><span className="label text-mute">PHOTO PENDING</span></div>
        )}
      </div>
      <div className="px-0.5 pt-2.5 pb-1">
        <p className="font-display text-[14px] leading-[1.1] group-hover:underline">{p.name}</p>
        {p.brand && <p className="label mt-0.5 text-[10px] text-mute">{p.brand}</p>}
        <p className="mt-1 flex items-baseline gap-2 text-[12px]">
          <span>{formatMoney(p.price_minor, p.currency)}</span>
          {av === "sold_out" && <span className="label text-[10px] text-signal">SOLD OUT</span>}
          {av === "unavailable" && <span className="label text-[10px] text-mute">UNAVAILABLE</span>}
          {av === "archived" && <span className="label text-[10px] text-mute">ARCHIVE</span>}
        </p>
      </div>
    </Wrapper>
  );
}

export function ProductGrid({ products, archived = false }: { products: Product[]; archived?: boolean }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
      {products.map((p, i) => (
        <li key={p.id}><ProductTile p={p} priority={i < 6} archived={archived} /></li>
      ))}
    </ul>
  );
}

export function EmptyState({ title, body, children }: { title: string; body?: string; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center border border-dashed border-line px-6 py-16 text-center">
      <p className="font-display text-[28px] leading-none">{title}</p>
      {body && <p className="mt-3 max-w-md text-mute">{body}</p>}
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}
