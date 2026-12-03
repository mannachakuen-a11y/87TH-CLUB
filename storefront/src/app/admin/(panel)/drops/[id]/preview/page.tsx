import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getDrop } from "@/lib/drops";
import { getSettings } from "@/lib/settings";
import { ClosedStore } from "@/components/ClosedStore";

export default async function PreviewClosed({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const d = getDrop((await params).id);
  if (!d) notFound();
  const s = getSettings();
  return <div className="-m-4 md:-m-8"><ClosedStore preview drop={d} serverTime={Date.now()} cities={s.cities} accessCodeEnabled={s.access_code_enabled} /></div>;
}
