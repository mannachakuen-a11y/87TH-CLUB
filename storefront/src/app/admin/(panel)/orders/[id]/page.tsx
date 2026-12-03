import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/format";
import { Card, Field, Notice, PageHead } from "@/components/admin/ui";
import { updateOrderAction } from "../../../actions";

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin();
  const o = db().prepare("SELECT * FROM orders WHERE id = ?").get((await params).id) as Record<string, string | number | null> | undefined;
  if (!o) notFound();
  const items = JSON.parse(String(o.line_items)) as { title: string; variant_title: string | null; sku: string | null; quantity: number; price_minor: number | null; vendor: string | null }[];
  const addr = JSON.parse(String(o.shipping_address ?? "null")) as Record<string, string> | null;
  const cur = String(o.currency);
  return (
    <>
      <PageHead title={`ORDER ${o.number}`} />
      {(await searchParams).saved && <div className="mb-4"><Notice tone="ok">Saved.</Notice></div>}
      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <Card title="ITEMS">
          <table className="w-full text-left text-[12px]"><tbody>
            {items.map((i, n) => (
              <tr key={n} className="border-t border-line"><td className="py-2">{i.title}<p className="text-mute">{[i.vendor, i.variant_title, i.sku].filter(Boolean).join(" · ")}</p></td><td>× {i.quantity}</td><td className="text-right">{formatMoney(i.price_minor, cur)}</td></tr>
            ))}
          </tbody></table>
          <dl className="mt-4 space-y-1 border-t border-line pt-3 text-[12px]">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatMoney(o.subtotal_minor as number, cur)}</dd></div>
            <div className="flex justify-between"><dt>Shipping ({o.shipping_method ?? "—"})</dt><dd>{formatMoney(o.shipping_minor as number, cur)}</dd></div>
            <div className="flex justify-between font-medium"><dt>Total</dt><dd>{formatMoney(o.total_minor as number, cur)}</dd></div>
          </dl>
        </Card>
        <div className="space-y-4">
          <Card title="CUSTOMER">
            <p>{o.customer_name ?? "—"}</p><p className="text-mute">{o.email}</p>
            {addr && <p className="mt-3 whitespace-pre-line text-[12px]">{[addr.name, addr.address1, addr.address2, [addr.city, addr.province, addr.zip].filter(Boolean).join(" "), addr.country, addr.phone].filter(Boolean).join("\n")}</p>}
          </Card>
          <Card title="STATUS">
            <p className="mb-3 text-[12px]">Payment: <strong className="uppercase">{o.financial_status}</strong> (from Shopify)</p>
            <form action={updateOrderAction} className="space-y-3">
              <input type="hidden" name="id" value={String(o.id)} />
              <Field label="Fulfilment"><select name="fulfillment_status" defaultValue={String(o.fulfillment_status ?? "unfulfilled")} className="field">
                <option value="unfulfilled">Unfulfilled</option><option value="processing">Processing</option><option value="fulfilled">Fulfilled</option><option value="cancelled">Cancelled</option></select></Field>
              <Field label="Internal note"><textarea name="note" rows={3} defaultValue={String(o.note ?? "")} className="field" /></Field>
              <button className="btn w-full">UPDATE</button>
            </form>
            <p className="mt-2 text-[11px] text-mute">Shipping labels and customer notifications are handled in Shopify admin.</p>
          </Card>
        </div>
      </div>
    </>
  );
}
