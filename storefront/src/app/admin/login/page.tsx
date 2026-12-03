import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { adminConfigured, isAdmin } from "@/lib/auth";
import { Wordmark } from "@/components/Logo";
import { AdminLoginForm } from "./form";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLogin() {
  if (await isAdmin()) redirect("/admin");
  const configured = adminConfigured();
  return (
    <main id="main" className="flex min-h-dvh items-center justify-center bg-paper px-4">
      <div className="w-full max-w-sm border border-line bg-white p-8">
        <Wordmark height={16} />
        <h1 className="label mt-6 mb-6">ADMINISTRATION</h1>
        {configured ? <AdminLoginForm /> : (
          <p className="text-[13px] text-mute">No administrator exists yet. Set <code>ADMIN_EMAIL</code> and <code>ADMIN_PASSWORD</code> (10+ characters) in the server environment and restart.</p>
        )}
      </div>
    </main>
  );
}
