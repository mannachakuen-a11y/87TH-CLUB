"use client";
import { useActionState } from "react";
import { sendContact } from "@/app/actions";

export function ContactForm() {
  const [state, action, pending] = useActionState(sendContact, null as null | { ok: boolean; message: string; fields?: Record<string, string> });
  if (state?.ok) return <p role="status" className="font-display text-[28px]">{state.message}</p>;
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="label mb-1 block text-mute">Name</span><input name="name" className="field" autoComplete="name" defaultValue={state?.fields?.name} /></label>
        <label className="block"><span className="label mb-1 block text-mute">Email *</span><input name="email" type="email" required className="field" autoComplete="email" defaultValue={state?.fields?.email} /></label>
      </div>
      <label className="block"><span className="label mb-1 block text-mute">Subject</span><input name="subject" className="field" defaultValue={state?.fields?.subject} /></label>
      <label className="block"><span className="label mb-1 block text-mute">Message *</span><textarea name="message" required rows={6} className="field" defaultValue={state?.fields?.message} /></label>
      {state && !state.ok && <p role="alert" className="text-signal">{state.message}</p>}
      <button className="btn" disabled={pending}>{pending ? "SENDING…" : "SEND"}</button>
    </form>
  );
}
