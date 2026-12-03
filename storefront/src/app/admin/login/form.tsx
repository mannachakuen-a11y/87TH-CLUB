"use client";
import { useActionState } from "react";
import { adminLogin } from "../actions";

export function AdminLoginForm() {
  const [state, action, pending] = useActionState(adminLogin, null as null | { error: string; email?: string });
  return (
    <form action={action} className="space-y-4">
      <label className="block"><span className="label mb-1 block text-mute">Email</span><input name="email" type="email" required autoComplete="username" defaultValue={state?.email} className="field" /></label>
      <label className="block"><span className="label mb-1 block text-mute">Password</span><input name="password" type="password" required autoComplete="current-password" className="field" /></label>
      {state?.error && <p role="alert" className="text-signal">{state.error}</p>}
      <button className="btn w-full" disabled={pending}>{pending ? "…" : "SIGN IN"}</button>
    </form>
  );
}
