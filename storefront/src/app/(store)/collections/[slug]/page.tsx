import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogueView } from "@/components/CatalogueView";
import { parseFilters } from "@/lib/products";
import { db } from "@/lib/db";

type P = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

function resolve(slug: string) {
  const cat = db().prepare("SELECT slug, name FROM categories WHERE slug = ? AND visible = 1").get(slug) as { slug: string; name: string } | undefined;
  if (cat) return { kind: "category" as const, title: cat.name, slug };
  const col = db().prepare("SELECT slug, title, description FROM collections WHERE slug = ? AND visible = 1").get(slug) as { slug: string; title: string; description: string } | undefined;
  if (col) return { kind: "collection" as const, title: col.title, slug, description: col.description };
  return null;
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const r = resolve((await params).slug);
  return r ? { title: r.title, alternates: { canonical: `/collections/${r.slug}` } } : {};
}

export default async function Collection({ params, searchParams }: P) {
  const { slug } = await params;
  const r = resolve(slug);
  if (!r) notFound();
  const base = r.kind === "category" ? { category: slug } : { collection: slug };
  return <CatalogueView title={r.title} base={base} filters={parseFilters(await searchParams)} active={r.kind === "category" ? slug : "all"} />;
}
