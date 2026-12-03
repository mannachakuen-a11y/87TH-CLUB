"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function AccessForm() {
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setErr(null);
    const code = new FormData(e.currentTarget).get("code");
    const res = await fetch("/api/access", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
    setBusy(false);
    if (res.ok) router.refresh();
    else setErr((await res.json().catch(() => ({}))).error ?? "Access denied.");
  }
  return (
    <form onSubmit={submit}>
      <label htmlFor="access-code" className="label mb-2 block text-paper/60">ACCESS CODE</label>
      <div className="flex border border-paper/30 focus-within:border-paper">
        <input id="access-code" name="code" required autoComplete="off" spellCheck={false} className="w-full bg-transparent px-3 py-3 text-[13px] tracking-[0.2em] uppercase outline-none placeholder:text-paper/30" placeholder="ENTER CODE" />
        <button disabled={busy} className="label shrink-0 bg-paper px-5 text-ink disabled:opacity-50">{busy ? "…" : "ENTER"}</button>
      </div>
      {err && <p role="alert" className="mt-2 text-[12px] text-signal">{err}</p>}
    </form>
  );
}
