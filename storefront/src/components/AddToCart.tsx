"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { sizeLabel } from "@/lib/format";

type V = { id: string; size: string | null; colour: string | null; inventory: number | null };

export function AddToCart({ variants, sizes, colours, priced, canBuy, stockKnown, closedReason }: {
  variants: V[]; sizes: string[]; colours: string[]; priced: boolean; canBuy: boolean; stockKnown: boolean; closedReason?: string;
}) {
  const router = useRouter();
  const [colour, setColour] = useState<string | null>(colours.length === 1 ? colours[0] : null);
  const [size, setSize] = useState<string | null>(sizes.length === 1 ? sizes[0] : null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const find = (s: string | null, c: string | null) => variants.find((v) => (v.size ?? null) === s && (v.colour ?? null) === c);
  const inStock = (s: string | null, c: string | null) => {
    if (c == null && colours.length > 1) return variants.some((v) => v.size === s && (v.inventory ?? 0) > 0);
    return (find(s, c)?.inventory ?? 0) > 0;
  };
  const selected = useMemo(() => find(sizes.length ? size : null, colours.length ? colour : null), [size, colour]); // eslint-disable-line react-hooks/exhaustive-deps
  const needsSize = sizes.length > 0 && !size;
  const needsColour = colours.length > 1 && !colour;
  const anyStock = variants.some((v) => (v.inventory ?? 0) > 0);

  async function add() {
    if (!selected) { setMsg({ ok: false, text: needsSize ? "Select a size." : "Select a colour." }); return; }
    setMsg(null);
    start(async () => {
      const res = await fetch("/api/cart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "add", variantId: selected.id, quantity: 1 }) });
      const j = await res.json().catch(() => ({}));
      if (res.ok) { setMsg({ ok: true, text: "Added to cart." }); router.refresh(); }
      else setMsg({ ok: false, text: j.error ?? "Could not add to cart." });
    });
  }

  const chip = (on: boolean, disabled: boolean) =>
    `label min-w-[64px] px-3 py-3 text-[11px] ${on ? "bg-ink text-white" : disabled ? "bg-chip text-mute/60 line-through cursor-not-allowed" : "bg-chip text-ink hover:bg-[#e0e0dc]"}`;

  return (
    <div className="space-y-5">
      {colours.length > 1 && (
        <fieldset>
          <legend className="label mb-2 text-mute">COLOUR {colour && <span className="text-ink">— {colour}</span>}</legend>
          <div className="flex flex-wrap gap-1.5" role="radiogroup">
            {colours.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={colour === c} onClick={() => setColour(c)} className={chip(colour === c, false)}>{c}</button>
            ))}
          </div>
        </fieldset>
      )}
      {sizes.length > 0 && (
        <fieldset>
          <legend className="label mb-2 text-mute">SIZE</legend>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Size">
            {sizes.map((s) => {
              const ok = inStock(s, colours.length ? colour : null);
              return (
                <button key={s} type="button" role="radio" aria-checked={size === s} aria-disabled={!ok} disabled={!ok}
                  onClick={() => setSize(s)} className={chip(size === s, !ok)} title={ok ? undefined : "Unavailable"}>
                  {sizeLabel(s)}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
      {!canBuy ? (
        <p className="label border border-line px-4 py-3 text-center text-mute">{closedReason ?? "UNAVAILABLE"}</p>
      ) : !priced ? (
        <p className="label border border-line px-4 py-3 text-center text-mute">PRICE TO BE CONFIRMED</p>
      ) : !stockKnown ? (
        <p className="label border border-line px-4 py-3 text-center text-mute">STOCK TO BE CONFIRMED</p>
      ) : !anyStock ? (
        <button disabled className="btn w-full">SOLD OUT</button>
      ) : (
        <button onClick={add} disabled={pending} className="btn w-full py-4">{pending ? "ADDING…" : needsSize ? "SELECT A SIZE" : needsColour ? "SELECT A COLOUR" : "ADD TO CART"}</button>
      )}
      {msg && (
        <p role="status" className={`text-[12px] ${msg.ok ? "" : "text-signal"}`}>
          {msg.text} {msg.ok && <Link href="/cart" className="link-u">View cart</Link>}
        </p>
      )}
    </div>
  );
}
