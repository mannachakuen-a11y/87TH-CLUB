import { SlidersHorizontal } from "lucide-react";
import type { Filters, facets as facetsFn } from "@/lib/products";
import { sizeLabel } from "@/lib/format";

type F = ReturnType<typeof facetsFn>;

/** Works without JavaScript: a plain GET form inside <details>. */
export function FilterBar({ action, f, facets, total, keep = {} }: { action: string; f: Filters; facets: F; total: number; keep?: Record<string, string> }) {
  const active = (f.brand?.length ?? 0) + (f.size?.length ?? 0) + (f.colour?.length ?? 0) + (f.min != null ? 1 : 0) + (f.max != null ? 1 : 0) + (f.availability === "in_stock" ? 1 : 0);
  const group = (title: string, name: string, opts: [string, number][], sel: string[] = [], fmt = (s: string) => s) =>
    opts.length ? (
      <fieldset>
        <legend className="label mb-2 text-mute">{title}</legend>
        <div className="flex flex-wrap gap-1.5">
          {opts.map(([v, n]) => (
            <label key={v} className="cursor-pointer">
              <input type="checkbox" name={name} value={v} defaultChecked={sel.includes(v)} className="peer sr-only" />
              <span className="label inline-block bg-chip px-2.5 py-1.5 text-[10px] peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-2">{fmt(v)} <span className="opacity-50">{n}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
    ) : null;
  return (
    <details className="group border-b border-line">
      <summary className="flex items-center justify-between py-3">
        <span className="label flex items-center gap-2"><SlidersHorizontal size={13} /> FILTER {active ? <span className="text-signal">({active})</span> : null}</span>
        <span className="label text-mute">{total} {total === 1 ? "ITEM" : "ITEMS"}</span>
      </summary>
      <form action={action} method="get" className="grid gap-6 pb-6 md:grid-cols-2 xl:grid-cols-4">
        {Object.entries(keep).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        {group("Brand", "brand", facets.brands, f.brand)}
        {group("Size", "size", facets.sizes, f.size, sizeLabel)}
        {group("Colour", "colour", facets.colours, f.colour)}
        <div className="space-y-5">
          <fieldset>
            <legend className="label mb-2 text-mute">Price</legend>
            <div className="flex items-center gap-2">
              <input name="min" type="number" min={0} inputMode="numeric" placeholder={facets.priceMin?.toString() ?? "Min"} defaultValue={f.min} className="field w-24" aria-label="Minimum price" />
              <span className="text-mute">—</span>
              <input name="max" type="number" min={0} inputMode="numeric" placeholder={facets.priceMax?.toString() ?? "Max"} defaultValue={f.max} className="field w-24" aria-label="Maximum price" />
            </div>
          </fieldset>
          <label className="flex items-center gap-2"><input type="checkbox" name="availability" value="in_stock" defaultChecked={f.availability === "in_stock"} className="accent-ink" /> <span className="label">In stock only</span></label>
          <label className="block">
            <span className="label mb-2 block text-mute">Sort</span>
            <select name="sort" defaultValue={f.sort} className="field">
              <option value="newest">Newest</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="alpha">Alphabetical</option>
            </select>
          </label>
          <div className="flex gap-2">
            <button className="btn">APPLY</button>
            <a href={action + (Object.keys(keep).length ? `?${new URLSearchParams(keep)}` : "")} className="btn-ghost">CLEAR</a>
          </div>
        </div>
      </form>
    </details>
  );
}
