import Link from "next/link";

export function PolicyPage({ title, body, fallback, updated }: { title: string; body?: string; fallback: React.ReactNode; updated?: string }) {
  return (
    <article className="mx-auto max-w-3xl px-4 pt-10 md:px-6">
      <h1 className="font-display text-[clamp(40px,6vw,80px)] leading-[0.85]">{title}</h1>
      {updated && <p className="label mt-3 text-mute">{updated}</p>}
      <div className="prose-87 mt-8 space-y-4 text-[14px] leading-relaxed whitespace-pre-line">
        {body?.trim() ? body : fallback}
      </div>
      <p className="mt-10 text-mute">Questions? <Link href="/contact" className="link-u">Contact the Club</Link>.</p>
    </article>
  );
}
