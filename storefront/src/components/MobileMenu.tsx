"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

export function MobileMenu({ nav }: { nav: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <div className="lg:hidden">
      <button onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className="-ml-1 p-1"><Menu size={20} strokeWidth={1.5} /></button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-50 flex flex-col bg-white">
          <div className="flex h-14 items-center justify-between border-b border-line px-4">
            <span className="label">MENU</span>
            <button onClick={() => setOpen(false)} aria-label="Close menu" className="p-1"><X size={20} strokeWidth={1.5} /></button>
          </div>
          <nav className="flex flex-col px-4 py-6" aria-label="Mobile">
            {[...nav, { href: "/search", label: "SEARCH" }, { href: "/account", label: "ACCOUNT" }, { href: "/cart", label: "CART" }].map((n) => (
              <Link key={n.href} href={n.href} className={`font-display border-b border-line py-3 text-[34px] leading-none ${path === n.href ? "text-signal" : ""}`}>{n.label}</Link>
            ))}
          </nav>
        </div>
      )}
    </div>
  );
}
