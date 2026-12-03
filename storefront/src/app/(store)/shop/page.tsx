import type { Metadata } from "next";
import { CatalogueView } from "@/components/CatalogueView";
import { parseFilters } from "@/lib/products";

export const metadata: Metadata = { title: "Shop", alternates: { canonical: "/shop" } };

export default async function Shop({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <CatalogueView title="SHOP ALL" base={{}} filters={parseFilters(await searchParams)} active="all" />;
}
