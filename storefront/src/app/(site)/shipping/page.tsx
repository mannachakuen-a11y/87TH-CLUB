import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Shipping Policy" };

export default function Shipping() {
  return <PolicyPage title="SHIPPING" body={getSettings().shipping_note}
    fallback={<p>Shipping destinations, rates and delivery times are confirmed at checkout before you pay. The full shipping policy is being finalised and will be published here.</p>} />;
}
