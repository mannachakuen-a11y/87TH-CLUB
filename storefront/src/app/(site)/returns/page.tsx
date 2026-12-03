import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Returns Policy" };

export default function Returns() {
  return <PolicyPage title="RETURNS" body={getSettings().returns_note}
    fallback={<p>The returns policy is being finalised and will be published here. If you need help with an order in the meantime, contact us with your order number.</p>} />;
}
