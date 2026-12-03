import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Contact" };

export default function Contact() {
  const s = getSettings();
  return (
    <div className="mx-auto grid max-w-[1400px] gap-12 px-4 pt-10 md:grid-cols-2 md:px-6">
      <div>
        <h1 className="font-display text-[clamp(40px,6vw,80px)] leading-[0.85]">CONTACT</h1>
        <p className="mt-6 max-w-sm text-[14px]">Orders, sizing, collaborations or just to say something real — write to the Club.</p>
        {s.contact_email && <p className="mt-4"><a href={`mailto:${s.contact_email}`} className="link-u">{s.contact_email}</a></p>}
      </div>
      <ContactForm />
    </div>
  );
}
