import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { Wordmark } from "@/components/Logo";
import { adminLogout } from "../actions";
import { AdminNav } from "./nav";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return (
    <div className="min-h-dvh bg-paper md:grid md:grid-cols-[220px_1fr]">
      <aside className="border-b border-line bg-white md:sticky md:top-0 md:h-dvh md:border-r md:border-b-0">
        <div className="flex items-center justify-between p-4 md:block">
          <Link href="/admin"><Wordmark height={14} /></Link>
          <p className="label mt-1 hidden text-[10px] text-mute md:block">ADMIN</p>
        </div>
        <AdminNav />
        <div className="hidden border-t border-line p-4 text-[11px] text-mute md:absolute md:bottom-0 md:block md:w-full">
          <p className="truncate">{user.email}</p>
          <div className="mt-2 flex gap-3">
            <Link href="/" className="underline">View store</Link>
            <form action={adminLogout}><button className="underline">Sign out</button></form>
          </div>
        </div>
      </aside>
      <main id="main" className="min-w-0 p-4 md:p-8">{children}</main>
    </div>
  );
}
