import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { dropState, getDrop } from "@/lib/drops";
import { pad } from "@/lib/format";
import { DropForm } from "@/components/admin/DropForm";
import { Badge, Notice, PageHead } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { dropStatusAction, previewDropAction } from "../../../actions";

export default async function EditDrop({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin();
  const d = getDrop((await params).id);
  if (!d) notFound();
  const state = dropState(d);
  const op = (o: string, label: string, confirmMsg?: string) => (
    <form action={dropStatusAction}><input type="hidden" name="id" value={d.id} /><input type="hidden" name="op" value={o} />
      {confirmMsg ? <ConfirmButton message={confirmMsg} className="btn-ghost">{label}</ConfirmButton> : <button className="btn-ghost">{label}</button>}</form>
  );
  return (
    <>
      <PageHead title={`${pad(d.number)} ${d.title}`}>
        <Badge tone={state === "LIVE" ? "red" : "dark"}>{state}</Badge>
      </PageHead>
      {(await searchParams).saved && <div className="mb-4"><Notice tone="ok">Saved.</Notice></div>}
      <div className="mb-6 flex flex-wrap gap-2">
        <Link href={`/admin/drops/${d.id}/preview`} className="btn-ghost">PREVIEW CLOSED PAGE</Link>
        <form action={previewDropAction}><input type="hidden" name="id" value={d.id} /><button className="btn-ghost">PREVIEW LIVE STORE</button></form>
        {d.status === "draft" && op("schedule", "SCHEDULE / PUBLISH")}
        {state !== "LIVE" && d.status !== "archived" && op("publish_now", "OPEN NOW", "Open this drop to the public immediately?")}
        {state === "LIVE" && op("close", "CLOSE NOW", "Close this drop now?")}
        {d.status !== "archived" && op("archive", "ARCHIVE")}
        {d.status !== "draft" && op("draft", "UNPUBLISH")}
        {op("delete", "DELETE", "Delete this drop? Products are kept.")}
      </div>
      <DropForm d={d} />
    </>
  );
}
