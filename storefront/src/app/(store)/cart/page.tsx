import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { getCart } from "@/lib/cart";
import { formatMoney, sizeLabel } from "@/lib/format";
import { shopifyStatus } from "@/lib/shopify";
import { CartQty, CheckoutButton } from "@/components/CartControls";
import { EmptyState } from "@/components/ProductTile";

export const metadata: Metadata = { title: "Cart", robots: { index: false } };

export default async function CartPage() {
  const cart = await getCart();
  const checkoutReady = shopifyStatus().storefront;
  return (
    <div className="mx-auto max-w-[1400px] px-4 pt-6 md:px-6">
      <h1 className="font-display text-[clamp(34px,4.5vw,64px)] leading-[0.85]">CART</h1>
      {!cart.lines.length ? (
        <div className="mt-8"><EmptyState title="YOUR CART IS EMPTY"><Link href="/shop" className="btn">SHOP</Link></EmptyState></div>
      ) : (
        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_360px]">
          <ul className="border-t border-line">
            {cart.lines.map((l) => (
              <li key={l.variant.id} className="grid grid-cols-[88px_1fr] gap-4 border-b border-line py-4 sm:grid-cols-[110px_1fr_auto]">
                <Link href={`/products/${l.product.slug}`} className="relative block aspect-[4/5] bg-white">
                  {l.product.images[0] ? <Image src={l.product.images[0].url} alt={l.product.name} fill sizes="110px" className="object-contain" /> : <span className="absolute inset-0 bg-paper" />}
                </Link>
                <div className="min-w-0">
                  {l.product.brand && <p className="label text-[10px] text-mute">{l.product.brand}</p>}
                  <Link href={`/products/${l.product.slug}`} className="font-display block text-[18px] leading-none hover:underline">{l.product.name}</Link>
                  <p className="label mt-2 text-[10px] text-mute">
                    {[l.variant.size && `SIZE ${sizeLabel(l.variant.size)}`, l.variant.colour].filter(Boolean).join(" · ")}
                  </p>
                  <p className="mt-1">{formatMoney(l.unit_minor, l.product.currency)}</p>
                  {l.problem && <p role="alert" className="mt-2 text-[12px] text-signal">{l.problem}</p>}
                  <div className="mt-3 sm:hidden"><CartQty variantId={l.variant.id} quantity={l.quantity} max={Math.max(l.variant.inventory ?? 0, l.quantity)} /></div>
                </div>
                <div className="hidden flex-col items-end justify-between sm:flex">
                  <p>{formatMoney(l.line_minor, l.product.currency)}</p>
                  <CartQty variantId={l.variant.id} quantity={l.quantity} max={Math.max(l.variant.inventory ?? 0, l.quantity)} />
                </div>
              </li>
            ))}
          </ul>
          <aside className="h-max border border-line p-5 lg:sticky lg:top-20" aria-label="Order summary">
            <p className="label mb-4">SUMMARY</p>
            <dl className="space-y-2 text-[13px]">
              <div className="flex justify-between"><dt>Items</dt><dd>{cart.count}</dd></div>
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatMoney(cart.subtotal_minor, cart.currency)}</dd></div>
              <div className="flex justify-between text-mute"><dt>Shipping</dt><dd>Calculated at checkout</dd></div>
            </dl>
            <div className="mt-5"><CheckoutButton disabled={!cart.valid} ready={checkoutReady} /></div>
            {!cart.valid && <p className="mt-3 text-[12px] text-signal">Resolve the items marked above before checkout.</p>}
            <p className="mt-4 text-[11px] text-mute">Stock is re-checked when you check out. Payment is processed securely by Shopify.</p>
          </aside>
        </div>
      )}
    </div>
  );
}
