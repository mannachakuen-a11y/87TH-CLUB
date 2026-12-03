import Link from "next/link";
import Image from "next/image";
import { requireAdmin } from "@/lib/auth";
import { adminListProducts, availabilityOf } from "@/lib/products";
import { getSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/format";
import { bulkProductAction } from "../../actions";
import { Badge, PageHead } from "@/components/admin/ui";

export default async function Products({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string }> }) {
  await requireAdmin();
  const { q, filter } = await searchParams;
  const featured = new Set(getSettings().featured_product_ids);
  let list = adminListProducts(q);
  if (filter === "review") list = list.filter((p) => p.flags.length);
  if (filter === "draft") list = list.filter((p) => p.status === "draft");
  if (filter === "noimage") list = list.filter((p) => !p.images.length);
  return (
    <>
      <PageHead title="PRODUCTS"><Link href="/admin/products/new" className="btn">NEW PRODUCT</Link></PageHead>
      <form className="mb-4 flex flex-wrap gap-2" method="get">
        <input name="q" defaultValue={q} placeholder="Search name, brand…" className="field max-w-xs" />
        <select name="filter" defaultValue={filter ?? ""} className="field max-w-[200px]">
          <option value="">All</option><option value="review">Needs review</option><option value="draft">Drafts</option><option value="noimage">Missing images</option>
        </select>
        <button className="btn-ghost">FILTER</button>
      </form>
      {!list.length ? <p className="text-mute">No products. <Link href="/admin/import" className="link-u">Import the catalogue</Link>.</p> : (
        <form action={bulkProductAction}>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <select name="op" className="field max-w-[220px]" aria-label="Bulk action">
              <option value="active">Set active</option><option value="draft">Set draft</option><option value="archived">Archive</option>
              <option value="feature">Feature on homepage</option><option value="unfeature">Remove from featured</option>
            </select>
            <button className="btn-ghost">APPLY TO SELECTED</button>
            <span className="text-[11px] text-mute">{list.length} products</span>
          </div>
          <div className="overflow-x-auto border border-line bg-white">
            <table className="w-full min-w-[900px] text-left text-[12px]">
              <thead className="label bg-paper text-[10px] text-mute"><tr><th className="w-8 p-2"></th><th></th><th>PRODUCT</th><th>CATEGORY</th><th>PRICE</th><th>STOCK</th><th>STATUS</th><th>FLAGS</th></tr></thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.id} className="border-t border-line align-middle">
                    <td className="p-2"><input type="checkbox" name="ids" value={p.id} aria-label={`Select ${p.name}`} /></td>
                    <td className="py-1"><div className="relative h-12 w-10 bg-paper">{p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="40px" className="object-contain" />}</div></td>
                    <td><Link href={`/admin/products/${p.id}`} className="font-medium underline">{p.name}</Link><p className="text-mute">{p.brand ?? <span className="text-signal">no brand</span>}{featured.has(p.id) && " · featured"}</p></td>
                    <td>{p.category?.name ?? <span className="text-signal">—</span>}</td>
                    <td>{p.price_minor == null ? <span className="text-signal">missing</span> : formatMoney(p.price_minor, p.currency)}</td>
                    <td>{p.inventory == null ? <span className="text-mute">unknown</span> : p.inventory}{availabilityOf(p) === "sold_out" && <span className="ml-1 text-signal">sold out</span>}</td>
                    <td><Badge tone={p.status === "active" ? "dark" : "muted"}>{p.status}</Badge>{p.visibility === "hidden" && <> <Badge tone="muted">hidden</Badge></>}</td>
                    <td>{p.flags.length ? <Badge tone="red">{p.flags.length}</Badge> : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </form>
      )}
    </>
  );
}
