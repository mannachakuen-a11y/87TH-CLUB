import Link from "next/link";

export function CategoryNav({ categories, active, showNew = true }: { categories: { slug: string; name: string }[]; active?: string; showNew?: boolean }) {
  const items = [{ href: "/shop", label: "ALL", key: "all" }, ...(showNew ? [{ href: "/new-arrivals", label: "NEW", key: "new" }] : []),
    ...categories.map((c) => ({ href: `/collections/${c.slug}`, label: c.name, key: c.slug }))];
  return (
    <nav aria-label="Categories" className="-mx-4 overflow-x-auto px-4 md:-mx-6 md:px-6 [scrollbar-width:none]">
      <ul className="flex min-w-max gap-x-5 border-b border-line">
        {items.map((i) => {
          const on = (active ?? "all") === i.key;
          return (
            <li key={i.key}>
              <Link href={i.href} aria-current={on ? "page" : undefined}
                className={`label block border-b-2 py-3 ${on ? "border-signal text-ink" : "border-transparent text-mute hover:text-ink"}`}>{i.label}</Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
