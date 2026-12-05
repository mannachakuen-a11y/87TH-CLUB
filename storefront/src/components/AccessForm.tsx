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
    <form onSubmit={submit} className="cs-type flex flex-col items-center">
      <div className="cs-form">
        <label htmlFor="access-code" className="sr-only">Password</label>
        <input id="access-code" name="code" type="password" required autoComplete="off" spellCheck={false} className="cs-input cs-type" placeholder="ENTRE PASSWORD" />
        <button disabled={busy} aria-label="Enter" className="cs-btn cs-type">{busy ? "…" : "ENTRE"}</button>
      </div>
      {err && <p role="alert" className="cs-err">{err}</p>}
    </form>
  );
}
