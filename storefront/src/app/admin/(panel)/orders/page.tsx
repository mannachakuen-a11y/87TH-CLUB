import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/format";
import { Badge, Notice, PageHead } from "@/components/admin/ui";
import { shopifyStatus } from "@/lib/shopify";

type O = { id: string; number: string; email: string; customer_name: string | null; financial_status: string; fulfillment_status: string | null; total_minor: number; currency: string; created_at: number; line_items: string; shipping_method: string | null };

export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const { status } = await searchParams;
  const orders = (status
    ? db().prepare("SELECT * FROM orders WHERE COALESCE(fulfillment_status,'unfulfilled') = ? ORDER BY created_at DESC").all(status)
    : db().prepare("SELECT * FROM orders ORDER BY created_at DESC").all()) as O[];
  return (
    <>
      <PageHead title="ORDERS" />
      {!shopifyStatus().webhooks && <div className="mb-4"><Notice tone="warn">SHOPIFY_WEBHOOK_SECRET is not set — paid orders cannot be received yet. Register an <code>orders/create</code>, <code>orders/paid</code> and <code>orders/updated</code> webhook pointing to <code>/api/webhooks/shopify</code>.</Notice></div>}
      <form className="mb-4 flex gap-2"><select name="status" defaultValue={status ?? ""} className="field max-w-[220px]"><option value="">All</option><option value="unfulfilled">Unfulfilled</option><option value="processing">Processing</option><option value="fulfilled">Fulfilled</option><option value="cancelled">Cancelled</option></select><button className="btn-ghost">FILTER</button></form>
      {!orders.length ? <p className="text-mute">No orders recorded.</p> : (
        <div className="overflow-x-auto border border-line bg-white">
          <table className="w-full min-w-[820px] text-left text-[12px]">
            <thead className="label bg-paper text-[10px] text-mute"><tr><th className="p-2">ORDER</th><th>DATE</th><th>CUSTOMER</th><th>ITEMS</th><th>PAYMENT</th><th>FULFILMENT</th><th>SHIPPING</th><th className="pr-2 text-right">TOTAL</th></tr></thead>
            <tbody>
              {orders.map((o) => {
                const items = JSON.parse(o.line_items) as { title: string; quantity: number }[];
                return (
                  <tr key={o.id} className="border-t border-line">
                    <td className="p-2"><Link href={`/admin/orders/${o.id}`} className="font-medium underline">{o.number}</Link></td>
                    <td>{new Date(o.created_at).toLocaleString("en-GB")}</td>
                    <td>{o.customer_name ?? "—"}<p className="text-mute">{o.email}</p></td>
                    <td>{items.map((i) => `${i.quantity}× ${i.title}`).join(", ")}</td>
                    <td><Badge tone={o.financial_status === "paid" ? "dark" : "muted"}>{o.financial_status}</Badge></td>
                    <td><Badge tone="muted">{o.fulfillment_status ?? "unfulfilled"}</Badge></td>
                    <td>{o.shipping_method ?? "—"}</td>
                    <td className="pr-2 text-right">{formatMoney(o.total_minor, o.currency)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
