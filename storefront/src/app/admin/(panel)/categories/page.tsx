import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card, PageHead } from "@/components/admin/ui";
import { saveCategoriesAction, saveCollectionAction } from "../../actions";

export default async function Categories() {
  await requireAdmin();
  const cats = db().prepare("SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS n FROM categories c ORDER BY position").all() as { id: number; slug: string; name: string; position: number; visible: number; n: number }[];
  const cols = db().prepare("SELECT c.*, (SELECT COUNT(*) FROM product_collections pc WHERE pc.collection_id = c.id) AS n FROM collections c ORDER BY position, title").all() as { id: number; slug: string; title: string; description: string; visible: number; n: number }[];
  return (
    <>
      <PageHead title="CATEGORIES" />
      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="CATEGORY NAVIGATION">
          <p className="mb-3 text-[11px] text-mute">Customers only see visible categories that contain at least one live product.</p>
          <form action={saveCategoriesAction}>
            <table className="w-full text-left text-[12px]">
              <thead className="label text-[10px] text-mute"><tr><th>ORDER</th><th>NAME</th><th>SLUG</th><th>PRODUCTS</th><th>VISIBLE</th></tr></thead>
              <tbody>
                {cats.map((c) => (
                  <tr key={c.id} className="border-t border-line">
                    <td className="py-1 pr-1"><input type="hidden" name="cat_id" value={c.id} /><input name={`pos_${c.id}`} type="number" defaultValue={c.position} className="field w-16 px-2" /></td>
                    <td className="pr-1"><input name={`name_${c.id}`} defaultValue={c.name} className="field" /></td>
                    <td className="text-mute">/collections/{c.slug}</td><td>{c.n}</td>
                    <td><input type="checkbox" name={`vis_${c.id}`} defaultChecked={!!c.visible} aria-label={`${c.name} visible`} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-3 flex gap-2"><input name="new_name" placeholder="New category" className="field max-w-xs" /><button className="btn">SAVE</button></div>
          </form>
        </Card>
        <Card title="COLLECTIONS">
          <p className="mb-3 text-[11px] text-mute">Curated groups at /collections/[slug]. A product can belong to many collections without being duplicated.</p>
          <div className="space-y-3">
            {cols.map((c) => (
              <form key={c.id} action={saveCollectionAction} className="grid grid-cols-[1fr_auto] gap-2 border-t border-line pt-3">
                <input type="hidden" name="id" value={c.id} />
                <input name="title" defaultValue={c.title} className="field" aria-label="Title" />
                <div className="flex items-center gap-2 text-[12px]"><label className="flex items-center gap-1"><input type="checkbox" name="visible" defaultChecked={!!c.visible} /> visible</label><span className="text-mute">{c.n} items</span></div>
                <input name="description" defaultValue={c.description} placeholder="Description" className="field" aria-label="Description" />
                <div className="flex gap-1"><button className="btn-ghost px-3 py-2">SAVE</button><button name="delete" value="1" className="btn-ghost px-3 py-2 text-signal">DELETE</button></div>
              </form>
            ))}
            <form action={saveCollectionAction} className="flex gap-2 border-t border-line pt-3"><input name="title" placeholder="New collection title" className="field" /><button className="btn">ADD</button></form>
          </div>
        </Card>
      </div>
    </>
  );
}
