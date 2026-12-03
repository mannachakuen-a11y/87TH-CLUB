import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { listDrops } from "@/lib/drops";
import { pad } from "@/lib/format";
import { Badge, PageHead } from "@/components/admin/ui";
import { previewDropAction } from "../../actions";
import { cookies } from "next/headers";

const tone = (s: string) => (s === "LIVE" ? "red" : s === "UPCOMING" ? "dark" : "muted") as "red" | "dark" | "muted";

export default async function Drops() {
  await requireAdmin();
  const drops = listDrops();
  const preview = (await cookies()).get("c87_preview_drop")?.value;
  return (
    <>
      <PageHead title="DROPS"><Link href="/admin/drops/new" className="btn">NEW DROP</Link></PageHead>
      {preview && <form action={previewDropAction} className="mb-4"><input type="hidden" name="id" value="" /><button className="btn-ghost">END LIVE-STORE PREVIEW</button></form>}
      {!drops.length ? <p className="text-mute">No drops yet. Create the first weekly release.</p> : (
        <div className="overflow-x-auto border border-line bg-white">
          <table className="w-full min-w-[760px] text-left text-[12px]">
            <thead className="label bg-paper text-[10px] text-mute"><tr><th className="p-2">#</th><th>TITLE</th><th>STATE</th><th>OPENS (UTC)</th><th>CLOSES (UTC)</th><th>PRODUCTS</th><th>VISIBILITY</th></tr></thead>
            <tbody>
              {drops.map((d) => (
                <tr key={d.id} className="border-t border-line">
                  <td className="p-2 font-display text-[20px] text-signal">{pad(d.number)}</td>
                  <td><Link href={`/admin/drops/${d.id}`} className="font-medium underline">{d.title}</Link></td>
                  <td><Badge tone={tone(d.state)}>{d.state}</Badge></td>
                  <td>{new Date(d.opens_at).toISOString().slice(0, 16).replace("T", " ")}</td>
                  <td>{d.closes_at ? new Date(d.closes_at).toISOString().slice(0, 16).replace("T", " ") : "—"}</td>
                  <td>{d.product_count}</td><td>{d.visibility}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
