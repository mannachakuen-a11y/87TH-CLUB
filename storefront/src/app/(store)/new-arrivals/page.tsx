import type { Metadata } from "next";
import { CatalogueView } from "@/components/CatalogueView";
import { parseFilters } from "@/lib/products";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "New Arrivals", alternates: { canonical: "/new-arrivals" } };

export default async function NewArrivals({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <CatalogueView title="NEW ARRIVALS" subtitle={`ADDED IN THE LAST ${getSettings().new_arrivals_days} DAYS`} base={{ newOnly: true }} filters={parseFilters(await searchParams)} active="new" />;
}
