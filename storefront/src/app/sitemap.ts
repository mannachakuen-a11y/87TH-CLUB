import type { MetadataRoute } from "next";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const statics = ["", "/shop", "/new-arrivals", "/drops", "/archive", "/about", "/contact", "/shipping", "/returns", "/privacy", "/terms"];
  const products = db().prepare("SELECT slug, updated_at FROM products WHERE status = 'active' AND visibility = 'public'").all() as { slug: string; updated_at: number }[];
  const cats = db().prepare("SELECT c.slug FROM categories c WHERE c.visible = 1 AND EXISTS (SELECT 1 FROM products p WHERE p.category_id = c.id AND p.status = 'active')").all() as { slug: string }[];
  return [
    ...statics.map((p) => ({ url: `${site}${p}`, changeFrequency: "weekly" as const })),
    ...cats.map((c) => ({ url: `${site}/collections/${c.slug}`, changeFrequency: "weekly" as const })),
    ...products.map((p) => ({ url: `${site}/products/${p.slug}`, lastModified: new Date(p.updated_at) })),
  ];
}
