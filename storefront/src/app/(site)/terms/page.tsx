import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default function Terms() {
  return <PolicyPage title="TERMS" fallback={<>
    <p>By using this website and placing an order you agree to these terms.</p>
    <p><strong>Products.</strong> THE 87TH CLUB is a curated reseller. The original brand of each item is shown on its product page. Photographs show the item offered; colours may vary slightly between screens.</p>
    <p><strong>Prices and availability.</strong> Prices are shown in the listed currency. Releases are limited; an item is only reserved once payment is completed.</p>
    <p><strong>Releases.</strong> Release times are fixed to a single global timestamp shown on the release page. Access codes are personal and may be withdrawn.</p>
    <p><strong>Orders.</strong> An order is confirmed only when you receive a confirmation after successful payment.</p>
    <p>These terms are being finalised by the Club; the published version will replace this summary.</p>
  </>} />;
}
