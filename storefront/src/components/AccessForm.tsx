"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function AccessForm({ tone = "dark" }: { tone?: "dark" | "light" }) {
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
  const btn = tone === "dark" ? "border-paper/45 text-paper hover:border-paper" : "border-ink/35 text-ink hover:border-ink";
  return (
    <form onSubmit={submit} className="font-mono w-full">
      <div className="flex items-stretch gap-4 md:gap-10">
        <label htmlFor="access-code" className="sr-only">Password</label>
        <input id="access-code" name="code" type="password" required autoComplete="off" spellCheck={false}
          className="h-[52px] min-w-0 flex-1 rounded-[14px] bg-[#7f151a] px-5 text-[16px] tracking-[0.12em] text-white uppercase outline-none placeholder:text-black/55 focus:ring-2 focus:ring-signal md:h-[92px] md:rounded-[20px] md:px-9 md:text-[22px]"
          placeholder="ENTER PASSWORD" />
        <button disabled={busy} className={`shrink-0 border-[3px] px-4 text-[16px] tracking-[0.06em] disabled:opacity-50 md:px-5 md:text-[22px] ${btn}`}>{busy ? "…" : "ENTER"}</button>
      </div>
      {err && <p role="alert" className="mt-3 text-center text-[13px] text-signal">{err}</p>}
    </form>
  );
}
