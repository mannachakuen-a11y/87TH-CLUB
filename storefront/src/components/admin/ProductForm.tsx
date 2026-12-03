import Image from "next/image";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import type { Product } from "@/lib/products";
import { saveProductAction } from "@/app/admin/actions";
import { Card, Field } from "./ui";

export function ProductForm({ p }: { p: Product | null }) {
  const cats = db().prepare("SELECT id, name FROM categories ORDER BY position").all() as { id: number; name: string }[];
  const cols = db().prepare("SELECT id, title FROM collections ORDER BY position, title").all() as { id: number; title: string }[];
  const drops = db().prepare("SELECT id, number, title FROM drops WHERE status != 'archived' ORDER BY opens_at DESC").all() as { id: string; number: number; title: string }[];
  const inCols = new Set(p ? (db().prepare("SELECT collection_id FROM product_collections WHERE product_id = ?").all(p.id) as { collection_id: number }[]).map((r) => r.collection_id) : []);
  const inDrops = new Set(p ? (db().prepare("SELECT drop_id FROM drop_products WHERE product_id = ?").all(p.id) as { drop_id: string }[]).map((r) => r.drop_id) : []);
  const s = getSettings();
  const money = (m: number | null) => (m == null ? "" : (m / 100).toString());
  const variants = [...(p?.variants ?? []), null, null, null];
  return (
    <form action={saveProductAction} className="grid gap-4 xl:grid-cols-[1fr_380px]">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="space-y-4">
        <Card title="DETAILS">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Product name *"><input name="name" required defaultValue={p?.name} className="field" /></Field>
            <Field label="Original brand"><input name="brand" defaultValue={p?.brand ?? ""} className="field" /></Field>
            <Field label="Category">
              <select name="category_id" defaultValue={p?.category_id ?? ""} className="field"><option value="">—</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            </Field>
            <Field label="Condition"><input name="condition" defaultValue={p?.condition ?? ""} placeholder="e.g. New with tags" className="field" /></Field>
            <Field label={`Price (${p?.currency ?? s.currency})`}><input name="price" inputMode="decimal" defaultValue={money(p?.price_minor ?? null)} className="field" /></Field>
            <Field label="Compare-at price"><input name="compare_at" inputMode="decimal" defaultValue={money(p?.compare_at_minor ?? null)} className="field" /></Field>
            <Field label="Currency"><input name="currency" defaultValue={p?.currency ?? s.currency} maxLength={3} className="field uppercase" /></Field>
            <Field label="URL slug"><input name="slug" defaultValue={p?.slug ?? ""} placeholder="auto" className="field" /></Field>
          </div>
          <div className="mt-4 grid gap-4">
            <Field label="Description"><textarea name="description" rows={4} defaultValue={p?.description ?? ""} className="field" /></Field>
            <Field label="Technical details"><textarea name="technical_details" rows={3} defaultValue={p?.technical_details ?? ""} className="field" /></Field>
            <Field label="Size guide"><textarea name="size_guide" rows={3} defaultValue={p?.size_guide ?? ""} className="field" /></Field>
          </div>
        </Card>

        <Card title="VARIANTS — SIZES, COLOURS & STOCK">
          <p className="mb-3 text-[11px] text-mute">Leave stock empty when the quantity is not confirmed — the size then shows as unavailable. Blank rows are ignored.</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[12px]">
              <thead className="label text-[10px] text-mute"><tr><th>SIZE</th><th>COLOUR</th><th>SKU</th><th>STOCK</th><th>PRICE OVERRIDE</th><th>DELETE</th></tr></thead>
              <tbody>
                {variants.map((v, i) => (
                  <tr key={v?.id ?? `new-${i}`}>
                    <td className="pr-1 py-1"><input type="hidden" name="v_id" value={v?.id ?? "new"} /><input name="v_size" defaultValue={v?.size ?? ""} className="field" placeholder="M" /></td>
                    <td className="pr-1"><input name="v_colour" defaultValue={v?.colour ?? ""} className="field" /></td>
                    <td className="pr-1"><input name="v_sku" defaultValue={v?.sku ?? ""} className="field" /></td>
                    <td className="pr-1"><input name="v_inventory" type="number" min={0} defaultValue={v?.inventory ?? ""} className="field w-24" /></td>
                    <td className="pr-1"><input name="v_price" inputMode="decimal" defaultValue={money(v?.price_minor ?? null)} className="field w-28" /></td>
                    <td>{v && <input type="checkbox" name="v_delete" value={v.id} aria-label="Delete variant" />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="PHOTOGRAPHS">
          {p?.images.length ? (
            <ul className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
              {p.images.map((im) => (
                <li key={im.id} className="border border-line p-2">
                  <div className="relative aspect-[4/5] bg-paper"><Image src={im.url} alt={im.alt ?? ""} fill sizes="200px" className="object-contain" /></div>
                  <div className="mt-2 grid grid-cols-[60px_1fr] gap-1">
                    <input name={`img_pos_${im.id}`} type="number" defaultValue={im.position} className="field px-2" aria-label="Position" />
                    <input name={`img_alt_${im.id}`} defaultValue={im.alt ?? ""} className="field px-2" aria-label="Alt text" placeholder="Alt text" />
                  </div>
                  <label className="mt-1 flex items-center gap-1 text-[11px]"><input type="checkbox" name="img_delete" value={im.id} /> remove</label>
                  {im.source_url && <p className="mt-1 truncate text-[10px] text-mute" title={im.source_url}>source: {im.source_url}</p>}
                </li>
              ))}
            </ul>
          ) : <p className="mb-3 text-mute">No photographs yet.</p>}
          <Field label="Upload photographs (front, back, side, details)"><input type="file" name="images" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="text-[12px]" /></Field>
        </Card>
      </div>

      <div className="space-y-4">
        <Card title="PUBLISHING">
          <div className="space-y-3">
            <Field label="Status"><select name="status" defaultValue={p?.status ?? "draft"} className="field"><option value="draft">Draft</option><option value="active">Active</option><option value="archived">Archived</option></select></Field>
            <Field label="Visibility"><select name="visibility" defaultValue={p?.visibility ?? "public"} className="field"><option value="public">Public</option><option value="hidden">Hidden</option></select></Field>
          </div>
          <button className="btn mt-4 w-full">SAVE PRODUCT</button>
        </Card>
        <Card title="DROPS">
          {drops.length ? drops.map((d) => (
            <label key={d.id} className="flex items-center gap-2 py-0.5"><input type="checkbox" name="drops" value={d.id} defaultChecked={inDrops.has(d.id)} /> {String(d.number).padStart(3, "0")} {d.title}</label>
          )) : <p className="text-mute">No drops yet.</p>}
          <p className="mt-2 text-[11px] text-mute">Products in an upcoming drop are hidden until it goes live.</p>
        </Card>
        <Card title="COLLECTIONS">
          {cols.length ? cols.map((c) => (
            <label key={c.id} className="flex items-center gap-2 py-0.5"><input type="checkbox" name="collections" value={c.id} defaultChecked={inCols.has(c.id)} /> {c.title}</label>
          )) : <p className="text-mute">No collections yet.</p>}
        </Card>
        {p && p.flags.length > 0 && (
          <Card title="REVIEW FLAGS">
            <p className="mb-2 text-[11px] text-mute">Untick a flag once resolved, then save.</p>
            {p.flags.map((f) => <label key={f} className="flex items-start gap-2 py-0.5 text-[12px]"><input type="checkbox" name="flags_keep" value={f} defaultChecked className="mt-0.5" /> {f}</label>)}
          </Card>
        )}
        {p?.source_data && (
          <Card title="SOURCE (SPREADSHEET)">
            <p className="mb-2 text-[11px] text-mute">{p.source_sheet} · row {p.source_row}</p>
            <dl className="space-y-1 text-[11px]">
              {Object.entries(JSON.parse(p.source_data) as Record<string, string>).map(([k, v]) => <div key={k}><dt className="text-mute">{k}</dt><dd className="break-all">{v}</dd></div>)}
            </dl>
          </Card>
        )}
      </div>
    </form>
  );
}
