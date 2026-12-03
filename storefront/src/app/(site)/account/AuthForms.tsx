"use client";
import { useActionState } from "react";
import { login, register } from "./actions";

export function AuthForms() {
  const [le, la, lp] = useActionState(login, null as null | { error: string; email?: string });
  const [re, ra, rp] = useActionState(register, null as null | { error: string; email?: string; name?: string });
  return (
    <div className="mt-10 grid gap-12 md:grid-cols-2">
      <form action={la} className="space-y-4" aria-labelledby="login-h">
        <h2 id="login-h" className="label">SIGN IN</h2>
        <label className="block"><span className="label mb-1 block text-mute">Email</span><input name="email" type="email" required autoComplete="email" defaultValue={le?.email} className="field" /></label>
        <label className="block"><span className="label mb-1 block text-mute">Password</span><input name="password" type="password" required autoComplete="current-password" className="field" /></label>
        {le?.error && <p role="alert" className="text-signal">{le.error}</p>}
        <button className="btn w-full" disabled={lp}>{lp ? "…" : "SIGN IN"}</button>
      </form>
      <form action={ra} className="space-y-4" aria-labelledby="reg-h">
        <h2 id="reg-h" className="label">CREATE ACCOUNT</h2>
        <label className="block"><span className="label mb-1 block text-mute">Name</span><input name="name" autoComplete="name" defaultValue={re?.name} className="field" /></label>
        <label className="block"><span className="label mb-1 block text-mute">Email</span><input name="email" type="email" required autoComplete="email" defaultValue={re?.email} className="field" /></label>
        <label className="block"><span className="label mb-1 block text-mute">Password (8+ characters)</span><input name="password" type="password" required minLength={8} autoComplete="new-password" className="field" /></label>
        {re?.error && <p role="alert" className="text-signal">{re.error}</p>}
        <button className="btn-ghost w-full" disabled={rp}>{rp ? "…" : "CREATE ACCOUNT"}</button>
        <p className="text-[11px] text-mute">Orders placed with the same email appear in your account.</p>
      </form>
    </div>
  );
}
