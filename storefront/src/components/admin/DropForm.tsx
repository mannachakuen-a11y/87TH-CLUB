import Image from "next/image";
import { db } from "@/lib/db";
import type { DropRow } from "@/lib/drops";
import { nextDropNumber } from "@/lib/drops";
import { utcToZoned } from "@/lib/tz";
import { formatMoney } from "@/lib/format";
import { saveDropAction } from "@/app/admin/actions";
import { Card, Field } from "./ui";

const ZONES = ["Africa/Nairobi", "Europe/London", "Europe/Paris", "Europe/Rome", "America/New_York", "America/Los_Angeles", "Asia/Tokyo", "Asia/Seoul", "UTC"];

export function DropForm({ d }: { d: DropRow | null }) {
  const products = db().prepare("SELECT id, name, brand, status, price_minor, currency FROM products WHERE status != 'archived' ORDER BY name").all() as { id: string; name: string; brand: string | null; status: string; price_minor: number | null; currency: string }[];
  const selected = new Set(d ? (db().prepare("SELECT product_id FROM drop_products WHERE drop_id = ?").all(d.id) as { product_id: string }[]).map((r) => r.product_id) : []);
  const tz = d?.timezone ?? "Africa/Nairobi";
  return (
    <form action={saveDropAction} className="grid gap-4 xl:grid-cols-[1fr_380px]">
      {d && <input type="hidden" name="id" value={d.id} />}
      <div className="space-y-4">
        <Card title="RELEASE">
          <div className="grid gap-4 md:grid-cols-[120px_1fr]">
            <Field label="Release no."><input name="number" type="number" min={1} required defaultValue={d?.number ?? nextDropNumber()} className="field" /></Field>
            <Field label="Release title"><input name="title" required defaultValue={d?.title ?? ""} placeholder="e.g. TRANSMISSION" className="field uppercase" /></Field>
          </div>
          <div className="mt-4"><Field label="Description"><textarea name="description" rows={3} defaultValue={d?.description ?? ""} className="field" /></Field></div>
        </Card>
        <Card title="SCHEDULE">
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Timezone"><select name="timezone" defaultValue={tz} className="field">{ZONES.map((z) => <option key={z}>{z}</option>)}</select></Field>
            <Field label="Opens (local to timezone) *"><input type="datetime-local" step={1} name="opens_local" required defaultValue={d ? utcToZoned(d.opens_at, tz) : ""} className="field" /></Field>
            <Field label="Closes (optional)"><input type="datetime-local" step={1} name="closes_local" defaultValue={d?.closes_at ? utcToZoned(d.closes_at, tz) : ""} className="field" /></Field>
          </div>
          <p className="mt-3 text-[11px] text-mute">Stored as one global UTC timestamp. Every city on the countdown page derives its local time from it.</p>
        </Card>
        <Card title={`PRODUCTS (${selected.size} SELECTED)`}>
          {!products.length ? <p className="text-mute">No products in the catalogue yet.</p> : (
            <div className="max-h-[420px] overflow-y-auto">
              {products.map((p) => (
                <label key={p.id} className="flex items-center gap-2 border-t border-line py-1.5 text-[12px]">
                  <input type="checkbox" name="product_ids" value={p.id} defaultChecked={selected.has(p.id)} />
                  <span className="flex-1">{p.name} <span className="text-mute">{p.brand}</span></span>
                  <span className="text-mute">{formatMoney(p.price_minor, p.currency)}</span>
                  {p.status !== "active" && <span className="label text-[9px] text-signal">{p.status}</span>}
                </label>
              ))}
            </div>
          )}
          <p className="mt-2 text-[11px] text-mute">Products are linked, not copied — stock stays shared with the main catalogue.</p>
        </Card>
      </div>
      <div className="space-y-4">
        <Card title="STATUS">
          <div className="space-y-3">
            <Field label="Status"><select name="status" defaultValue={d?.status ?? "draft"} className="field">
              <option value="draft">Draft (not published)</option><option value="scheduled">Scheduled / published</option><option value="closed">Closed</option><option value="archived">Archived</option></select></Field>
            <Field label="Visibility"><select name="visibility" defaultValue={d?.visibility ?? "public"} className="field"><option value="public">Public</option><option value="private">Private</option></select></Field>
            <Field label="After closing"><select name="after_close" defaultValue={d?.after_close ?? "archive"} className="field">
              <option value="archive">Move products to archive</option><option value="keep">Keep products in the shop</option></select></Field>
            <label className="flex items-center gap-2"><input type="checkbox" name="auto_archive" defaultChecked={d ? !!d.auto_archive : true} /> Archive automatically at closing time</label>
          </div>
          <button className="btn mt-4 w-full">SAVE DROP</button>
        </Card>
        <Card title="CAMPAIGN ARTWORK">
          {d?.artwork_url && <div className="relative mb-3 aspect-video bg-paper"><Image src={d.artwork_url} alt="" fill sizes="380px" className="object-cover" /></div>}
          <input type="file" name="artwork" accept="image/jpeg,image/png,image/webp,image/avif" className="text-[12px]" />
        </Card>
      </div>
    </form>
  );
}
