import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card, PageHead } from "@/components/admin/ui";

export default async function Inbox() {
  await requireAdmin();
  const msgs = db().prepare("SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 200").all() as { id: number; name: string; email: string; subject: string; message: string; created_at: number }[];
  const subs = db().prepare("SELECT * FROM newsletter ORDER BY created_at DESC").all() as { email: string; created_at: number }[];
  return (
    <>
      <PageHead title="INBOX" />
      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <Card title={`CONTACT MESSAGES (${msgs.length})`}>
          {!msgs.length ? <p className="text-mute">No messages.</p> : msgs.map((m) => (
            <article key={m.id} className="border-t border-line py-3">
              <p className="text-[12px]"><strong>{m.name || "—"}</strong> · <a href={`mailto:${m.email}`} className="underline">{m.email}</a> · <span className="text-mute">{new Date(m.created_at).toLocaleString("en-GB")}</span></p>
              {m.subject && <p className="font-medium">{m.subject}</p>}
              <p className="mt-1 whitespace-pre-line">{m.message}</p>
            </article>
          ))}
        </Card>
        <Card title={`NEWSLETTER (${subs.length})`}>
          {!subs.length ? <p className="text-mute">No subscribers.</p> : <ul className="space-y-1 text-[12px]">{subs.map((s) => <li key={s.email}>{s.email}</li>)}</ul>}
        </Card>
      </div>
    </>
  );
}
