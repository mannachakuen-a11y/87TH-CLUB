import { applyFilters, categoriesWithProducts, facets, visibleProducts, type Filters } from "@/lib/products";
import { CategoryNav } from "./CategoryNav";
import { FilterBar } from "./FilterBar";
import { EmptyState, ProductGrid } from "./ProductTile";
import Link from "next/link";

export async function CatalogueView({ title, subtitle, base, active, filters, keep }: {
  title: string; subtitle?: string; base: Filters; filters: Filters; active?: string; keep?: Record<string, string>; }) {
  const all = await visibleProducts();
  const scope = applyFilters(all, { ...base, sort: "newest" });
  const list = applyFilters(scope, { ...filters, ...base });
  const action = active && active !== "all" && active !== "new" ? `/collections/${active}` : active === "new" ? "/new-arrivals" : "/shop";
  return (
    <div className="mx-auto max-w-[1920px] px-4 pt-6 md:px-6">
      <div className="mb-2 flex items-end justify-between gap-4">
        <h1 className="font-display text-[clamp(34px,4.5vw,64px)] leading-[0.85]">{title}</h1>
        {subtitle && <p className="label hidden text-mute md:block">{subtitle}</p>}
      </div>
      <CategoryNav categories={categoriesWithProducts(all)} active={active} />
      <FilterBar action={keep?.q ? "/search" : action} f={filters} facets={facets(scope)} total={list.length} keep={keep} />
      <div className="pt-6">
        {list.length ? <ProductGrid products={list} /> : all.length ? (
          <EmptyState title="NOTHING MATCHES" body="No products match these filters."><Link href={action} className="btn-ghost">CLEAR FILTERS</Link></EmptyState>
        ) : (
          <EmptyState title="THE CATALOGUE IS BEING PREPARED" body="Products appear here as soon as they are imported and published." />
        )}
      </div>
    </div>
  );
}
