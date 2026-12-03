import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getProductById } from "@/lib/products";
import { shopifyStatus } from "@/lib/shopify";
import { ProductForm } from "@/components/admin/ProductForm";
import { Notice, PageHead } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deleteProductAction, syncProductAction } from "../../../actions";

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  await requireAdmin();
  const p = getProductById((await params).id);
  if (!p) notFound();
  const sp = await searchParams;
  const sh = shopifyStatus();
  return (
    <>
      <PageHead title={p.name}>
        <Link href={`/products/${p.slug}`} className="btn-ghost" target="_blank">VIEW</Link>
        <form action={syncProductAction}><input type="hidden" name="id" value={p.id} /><button className="btn-ghost" disabled={!sh.admin} title={sh.admin ? "" : "Shopify Admin API not configured"}>SYNC TO SHOPIFY</button></form>
        <form action={deleteProductAction}><input type="hidden" name="id" value={p.id} /><ConfirmButton message="Delete this product permanently?" className="btn-ghost border-signal text-signal hover:bg-signal">DELETE</ConfirmButton></form>
      </PageHead>
      <div className="mb-4 space-y-2">
        {sp.saved && <Notice tone="ok">Saved.</Notice>}
        {sp.synced && <Notice tone="ok">Synced to Shopify ({p.shopify_product_id}).</Notice>}
        {sp.sync_error && <Notice tone="warn">Shopify sync failed: {sp.sync_error}</Notice>}
        {p.shopify_product_id ? <p className="text-[11px] text-mute">Shopify: {p.shopify_product_id} · {p.variants.filter((v) => v.shopify_variant_id).length}/{p.variants.length} variants linked</p>
          : <p className="text-[11px] text-mute">Not synced to Shopify — this product cannot be checked out until it is.</p>}
      </div>
      <ProductForm p={p} />
    </>
  );
}
