import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { getStoreState, listDrops } from "@/lib/drops";
import { getSettings } from "@/lib/settings";
import { adminListProducts } from "@/lib/products";
import { shopifyStatus } from "@/lib/shopify";
import { googleConfigured } from "@/lib/google";
import { formatMoney, pad } from "@/lib/format";
import { Badge, Card, Notice, PageHead, Stat } from "@/components/admin/ui";

export default async function Overview() {
  await requireAdmin();
  const s = getSettings();
  const state = await getStoreState();
  const products = adminListProducts();
  const variants = products.flatMap((p) => p.variants.map((v) => ({ ...v, p })));
  const low = variants.filter((v) => v.inventory != null && v.inventory > 0 && v.inventory <= s.low_stock_threshold);
  const soldOut = products.filter((p) => p.status === "active" && p.inventory === 0);
  const orders = db().prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT 8").all() as { id: string; number: string; email: string; customer_name: string; financial_status: string; fulfillment_status: string; total_minor: number; currency: string; created_at: number }[];
  const rev = db().prepare("SELECT currency, SUM(total_minor) AS t, COUNT(*) AS n FROM orders WHERE financial_status IN ('paid','partially_refunded') GROUP BY currency").all() as { currency: string; t: number; n: number }[];
  const totalOrders = (db().prepare("SELECT COUNT(*) AS n FROM orders").get() as { n: number }).n;
  const drops = listDrops();
  const upcoming = drops.filter((d) => d.state === "UPCOMING").sort((a, b) => a.opens_at - b.opens_at)[0];
  const review = products.filter((p) => p.flags.length).length;
  const sh = shopifyStatus();
  const lastImport = db().prepare("SELECT * FROM import_runs ORDER BY id DESC LIMIT 1").get() as { started_at: number; ok: number } | undefined;

  return (
    <>
      <PageHead title="OVERVIEW">
        <Link href="/admin/products/new" className="btn">NEW PRODUCT</Link>
        <Link href="/admin/drops/new" className="btn-ghost">NEW DROP</Link>
      </PageHead>

      <div className="mb-6 space-y-2">
        <Notice tone={state.open ? "ok" : "warn"}>
          Store is <strong>{state.open ? "OPEN" : "CLOSED"}</strong> to the public (mode: {s.store_mode}).
          {state.live && <> Live: <strong>{pad(state.live.number)} {state.live.title}</strong>.</>}
          {state.next && <> Next release: <strong>{pad(state.next.number)} {state.next.title}</strong> on {new Date(state.next.opens_at).toUTCString()}.</>}
          {" "}<Link href="/admin/settings" className="link-u">Change</Link>
        </Notice>
        {!products.length && <Notice tone="warn">The catalogue is empty. <Link href="/admin/import" className="link-u">Import the product spreadsheet</Link> or <Link href="/admin/products/new" className="link-u">add a product</Link>.</Notice>}
        {!sh.storefront && <Notice tone="warn">Checkout is not connected: Shopify credentials are not configured, so customers cannot pay yet. See <Link href="/admin/settings" className="link-u">Store settings → Integrations</Link>.</Notice>}
        {!googleConfigured() && <Notice>Google Sheets import is not authorised on the server. Spreadsheet files (.xlsx/.csv) can still be uploaded on the <Link href="/admin/import" className="link-u">import page</Link>.</Notice>}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
        <Stat label="PRODUCTS" value={products.length} />
        <Stat label="ACTIVE" value={products.filter((p) => p.status === "active").length} />
        <Stat label="NEEDS REVIEW" value={review} tone={review ? "red" : undefined} />
        <Stat label="ORDERS" value={totalOrders} />
        <Stat label="REVENUE (PAID)" value={rev.length ? rev.map((r) => formatMoney(r.t, r.currency)).join(" + ") : "—"} />
        <Stat label="LOW STOCK" value={low.length} tone={low.length ? "red" : undefined} />
        <Stat label="SOLD OUT" value={soldOut.length} />
        <Stat label="DROPS" value={drops.length} />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <Card title="ACTIVE DROP">
          {state.live ? <Link href={`/admin/drops/${state.live.id}`} className="font-display text-[28px] leading-none hover:underline"><span className="text-signal">{pad(state.live.number)}</span> {state.live.title}</Link> : <p className="text-mute">None live.</p>}
        </Card>
        <Card title="UPCOMING DROP">
          {upcoming ? <><Link href={`/admin/drops/${upcoming.id}`} className="font-display text-[28px] leading-none hover:underline"><span className="text-signal">{pad(upcoming.number)}</span> {upcoming.title}</Link><p className="mt-2 text-mute">{new Date(upcoming.opens_at).toUTCString()} · {upcoming.product_count} products</p></> : <p className="text-mute">Nothing scheduled.</p>}
        </Card>
        <Card title="CATALOGUE IMPORT">
          {lastImport ? <p>Last run {new Date(lastImport.started_at).toLocaleString("en-GB")} — {lastImport.ok ? "completed" : <span className="text-signal">failed</span>}.</p> : <p className="text-mute">Never run.</p>}
          <Link href="/admin/import" className="link-u mt-2 inline-block">Open import</Link>
        </Card>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <Card title="RECENT ORDERS">
          {!orders.length ? <p className="text-mute">No orders yet. Orders appear here when Shopify confirms them via webhook.</p> : (
            <table className="w-full text-left text-[12px]"><tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-t border-line"><td className="py-2"><Link href={`/admin/orders/${o.id}`} className="underline">{o.number}</Link></td><td>{o.customer_name ?? o.email}</td>
                  <td><Badge>{o.financial_status}</Badge></td><td><Badge tone="muted">{o.fulfillment_status ?? "unfulfilled"}</Badge></td><td className="text-right">{formatMoney(o.total_minor, o.currency)}</td></tr>
              ))}
            </tbody></table>
          )}
        </Card>
        <Card title="LOW STOCK">
          {!low.length ? <p className="text-mute">No variants at or below {s.low_stock_threshold}.</p> : (
            <table className="w-full text-left text-[12px]"><tbody>
              {low.slice(0, 12).map((v) => (
                <tr key={v.id} className="border-t border-line"><td className="py-2"><Link href={`/admin/products/${v.p.id}`} className="underline">{v.p.name}</Link></td><td>{[v.size, v.colour].filter(Boolean).join(" / ")}</td><td className="text-right text-signal">{v.inventory}</td></tr>
              ))}
            </tbody></table>
          )}
        </Card>
      </div>
    </>
  );
}
