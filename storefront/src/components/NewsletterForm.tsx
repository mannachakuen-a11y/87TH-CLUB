"use client";
import { useActionState } from "react";
import { subscribe } from "@/app/actions";

export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribe, null as null | { ok: boolean; message: string; fields?: { email: string } });
  return (
    <form action={action} className="space-y-2">
      <label htmlFor="nl-email" className="label block text-mute">NEWSLETTER</label>
      <div className="flex">
        <input id="nl-email" name="email" type="email" required placeholder="Email address" className="field border-r-0" autoComplete="email" defaultValue={state?.fields?.email} />
        <button className="btn shrink-0 px-4" disabled={pending}>{pending ? "…" : "JOIN"}</button>
      </div>
      {state && <p role="status" className={`text-[12px] ${state.ok ? "" : "text-signal"}`}>{state.message}</p>}
    </form>
  );
}
