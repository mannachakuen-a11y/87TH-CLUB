import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/format";
import { AuthForms } from "./AuthForms";
import { logout } from "./actions";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

type O = { id: string; number: string; financial_status: string | null; fulfillment_status: string | null; total_minor: number | null; currency: string; created_at: number; line_items: string };

export default async function Account() {
  const user = await currentUser();
  if (!user) return (
    <div className="mx-auto max-w-[1100px] px-4 pt-10 md:px-6">
      <h1 className="font-display text-[clamp(40px,6vw,80px)] leading-[0.85]">ACCOUNT</h1>
      <AuthForms />
    </div>
  );
  const orders = db().prepare("SELECT * FROM orders WHERE lower(email) = ? ORDER BY created_at DESC").all(user.email) as O[];
  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-10 md:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[clamp(40px,6vw,80px)] leading-[0.85]">ACCOUNT</h1>
          <p className="mt-2 text-mute">{user.name ? `${user.name} · ` : ""}{user.email}</p>
        </div>
        <div className="flex gap-2">
          {user.role === "admin" && <Link href="/admin" className="btn-ghost">ADMIN</Link>}
          <form action={logout}><button className="btn-ghost">SIGN OUT</button></form>
        </div>
      </div>
      <h2 className="label mt-12 mb-3 text-mute">ORDERS</h2>
      {!orders.length ? <p className="border-t border-line pt-4 text-mute">No orders yet. <Link href="/shop" className="link-u">Shop</Link>.</p> : (
        <table className="w-full border-t border-line text-left">
          <thead className="label text-[10px] text-mute"><tr><th className="py-2">ORDER</th><th>DATE</th><th>ITEMS</th><th>PAYMENT</th><th>FULFILMENT</th><th className="text-right">TOTAL</th></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-t border-line">
                <td className="py-3 font-medium">{o.number}</td>
                <td>{new Date(o.created_at).toLocaleDateString("en-GB")}</td>
                <td>{(JSON.parse(o.line_items) as { quantity: number }[]).reduce((s, l) => s + l.quantity, 0)}</td>
                <td className="uppercase">{o.financial_status ?? "—"}</td>
                <td className="uppercase">{o.fulfillment_status ?? "—"}</td>
                <td className="text-right">{formatMoney(o.total_minor, o.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
