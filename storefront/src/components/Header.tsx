import Link from "next/link";
import { Search, ShoppingBag, User } from "lucide-react";
import { Wordmark } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { cartCount } from "@/lib/cart";
import { getSettings } from "@/lib/settings";

export const NAV = [
  { href: "/shop", label: "SHOP" },
  { href: "/new-arrivals", label: "NEW ARRIVALS" },
  { href: "/drops", label: "DROPS" },
  { href: "/archive", label: "ARCHIVE" },
  { href: "/about", label: "ABOUT" },
];

export async function Header() {
  const [count, s] = [await cartCount(), getSettings()];
  return (
    <>
      {s.announcement_enabled && s.announcement && (
        <div className="bg-ink px-4 py-2 text-center text-[11px] font-medium tracking-[0.1em] text-white uppercase">{s.announcement}</div>
      )}
      <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
        <div className="mx-auto flex h-14 max-w-[1920px] items-center gap-6 px-4 md:px-6">
          <MobileMenu nav={NAV} />
          <Link href="/" aria-label="THE 87TH CLUB — home" className="shrink-0">
            <Wordmark height={17} />
          </Link>
          <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="label hover:text-mute">{n.label}</Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-5">
            <Link href="/search" className="label flex items-center gap-1.5 hover:text-mute" aria-label="Search">
              <Search size={15} strokeWidth={1.75} /><span className="hidden md:inline">SEARCH</span>
            </Link>
            <Link href="/account" className="label hidden items-center gap-1.5 hover:text-mute sm:flex" aria-label="Account">
              <User size={15} strokeWidth={1.75} /><span className="hidden md:inline">ACCOUNT</span>
            </Link>
            <Link href="/cart" className="label flex items-center gap-1.5 hover:text-mute" aria-label={`Cart, ${count} items`}>
              <ShoppingBag size={15} strokeWidth={1.75} /><span className="hidden md:inline">CART</span>
              <span className={count ? "text-signal" : "text-mute"}>({count})</span>
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
