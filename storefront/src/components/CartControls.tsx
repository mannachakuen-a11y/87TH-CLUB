"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus } from "lucide-react";

async function call(body: object) {
  const res = await fetch("/api/cart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error ?? "Something went wrong.");
}

export function CartQty({ variantId, quantity, max }: { variantId: string; quantity: number; max: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const set = (q: number) => start(async () => {
    setErr(null);
    try { await call({ action: "set", variantId, quantity: q }); router.refresh(); } catch (e) { setErr((e as Error).message); }
  });
  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <div className="flex items-center gap-3">
        <div className="flex items-center border border-line" aria-busy={pending}>
          <button onClick={() => set(quantity - 1)} disabled={pending} className="p-2 disabled:opacity-40" aria-label="Decrease quantity"><Minus size={12} /></button>
          <span className="w-7 text-center tabular-nums" aria-live="polite" aria-label="Quantity">{quantity}</span>
          <button onClick={() => set(quantity + 1)} disabled={pending || quantity >= max} className="p-2 disabled:opacity-40" aria-label="Increase quantity"><Plus size={12} /></button>
        </div>
        <button onClick={() => set(0)} disabled={pending} className="label text-[10px] text-mute underline hover:text-ink">REMOVE</button>
      </div>
      {err && <p role="alert" className="text-[11px] text-signal">{err}</p>}
    </div>
  );
}

export function CheckoutButton({ disabled, ready }: { disabled: boolean; ready: boolean }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const go = () => start(async () => {
    setErr(null);
    const res = await fetch("/api/checkout", { method: "POST" });
    const j = await res.json().catch(() => ({}));
    if (res.ok && j.url) window.location.href = j.url;
    else setErr(j.error ?? "Checkout is unavailable.");
  });
  return (
    <>
      <button onClick={go} disabled={disabled || pending} className="btn w-full py-4">{pending ? "PREPARING CHECKOUT…" : "CHECKOUT"}</button>
      {!ready && <p className="mt-2 text-[11px] text-mute">Online payment is not yet connected for this store.</p>}
      {err && <p role="alert" className="mt-2 text-[12px] text-signal">{err}</p>}
    </>
  );
}
