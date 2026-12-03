import Link from "next/link";
import { Emblem } from "./Logo";
import { getSettings } from "@/lib/settings";
import { NewsletterForm } from "./NewsletterForm";

export function Footer() {
  const s = getSettings();
  const cols = [
    { title: "CLUB", links: [{ href: "/about", label: "About" }, { href: "/drops", label: "Drops" }, { href: "/archive", label: "Archive" }, { href: "/contact", label: "Contact" }] },
    { title: "HELP", links: [{ href: "/shipping", label: "Shipping" }, { href: "/returns", label: "Returns" }, { href: "/terms", label: "Terms" }, { href: "/privacy", label: "Privacy" }] },
    { title: "FOLLOW", links: [
      ...(s.instagram_url ? [{ href: s.instagram_url, label: "Instagram" }] : [{ href: "", label: "Instagram" }]),
      ...(s.tiktok_url ? [{ href: s.tiktok_url, label: "TikTok" }] : [{ href: "", label: "TikTok" }]),
    ] },
  ];
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto grid max-w-[1920px] gap-10 px-4 py-12 md:grid-cols-[1.4fr_repeat(3,1fr)] md:px-6">
        <div className="max-w-sm">
          <Emblem size={44} />
          <p className="font-display mt-5 text-[26px] leading-[0.95]">LIFE IS ART.<br />YOU ARE THE ARTIST.</p>
          <div className="mt-6"><NewsletterForm /></div>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <p className="label mb-3 text-mute">{c.title}</p>
            <ul className="space-y-1.5">
              {c.links.map((l) => (
                <li key={l.label}>
                  {l.href ? (
                    <Link href={l.href} className="hover:text-mute" {...(l.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{l.label}</Link>
                  ) : <span className="text-mute" title="Link not configured yet">{l.label}</span>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto flex max-w-[1920px] flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-4 text-[11px] text-mute md:px-6">
        <span>© {new Date().getFullYear()} THE 87TH CLUB. All rights reserved.</span>
        <span className="tracking-[0.08em] uppercase">Make something beautiful of it.</span>
      </div>
    </footer>
  );
}
