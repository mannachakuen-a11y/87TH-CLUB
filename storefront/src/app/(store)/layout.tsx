import { getStoreState } from "@/lib/drops";
import { getSettings } from "@/lib/settings";
import { ClosedStore } from "@/components/ClosedStore";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import Link from "next/link";
import { previewDropId } from "@/lib/products";
import { getDrop } from "@/lib/drops";

export const dynamic = "force-dynamic";

/** Every shopping route is gated here, server-side. */
export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const state = await getStoreState();
  if (!state.access) {
    return <ClosedStore drop={state.next} serverTime={state.serverTime} cities={getSettings().cities} accessCodeEnabled={state.accessCodeEnabled} />;
  }
  const pid = await previewDropId();
  const preview = pid ? getDrop(pid) : undefined;
  return (
    <>
      {preview && (
        <div className="bg-signal px-4 py-1.5 text-center text-[11px] font-medium tracking-[0.1em] text-white">
          PREVIEWING RELEASE {String(preview.number).padStart(3, "0")} {preview.title} AS LIVE · <Link href="/admin/drops" className="underline">END PREVIEW</Link>
        </div>
      )}
      {state.via === "admin" && !state.open && (
        <div className="bg-signal px-4 py-1.5 text-center text-[11px] font-medium tracking-[0.1em] text-white">
          ADMIN PREVIEW — STORE IS CLOSED TO THE PUBLIC · <Link href="/admin" className="underline">DASHBOARD</Link>
        </div>
      )}
      {state.via === "code" && (
        <div className="bg-ink px-4 py-1.5 text-center text-[11px] font-medium tracking-[0.1em] text-white">EARLY ACCESS GRANTED</div>
      )}
      <Header />
      <main id="main">{children}</main>
      <Footer />
    </>
  );
}
