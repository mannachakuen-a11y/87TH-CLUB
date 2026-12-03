"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  ["/admin", "Overview"], ["/admin/products", "Products"], ["/admin/drops", "Drops"], ["/admin/orders", "Orders"],
  ["/admin/import", "Catalogue import"], ["/admin/categories", "Categories"], ["/admin/settings", "Store settings"], ["/admin/inbox", "Inbox"],
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-col md:px-2">
      {ITEMS.map(([href, label]) => {
        const on = href === "/admin" ? path === href : path.startsWith(href);
        return <Link key={href} href={href} aria-current={on ? "page" : undefined}
          className={`shrink-0 px-3 py-2 text-[12px] ${on ? "bg-ink text-white" : "hover:bg-paper"}`}>{label}</Link>;
      })}
    </nav>
  );
}
