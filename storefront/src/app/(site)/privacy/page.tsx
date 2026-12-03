import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function Privacy() {
  return <PolicyPage title="PRIVACY" fallback={<>
    <p>This page describes what this website actually collects and why.</p>
    <p><strong>Account.</strong> If you create an account we store your name, email address and a one-way hash of your password. We never store your password itself.</p>
    <p><strong>Orders.</strong> Payment is handled by Shopify on its secure checkout. We never see or store card details. After a successful payment, Shopify sends us the order: your name, email, delivery address, items and totals, which we keep to fulfil and support your order.</p>
    <p><strong>Newsletter and contact.</strong> If you join the newsletter or send a message, we store your email address and message so we can reply.</p>
    <p><strong>Cookies.</strong> We use strictly necessary cookies only: one for your cart, one to keep you signed in, and one to remember a valid release access code. We do not use advertising cookies.</p>
    <p><strong>Your rights.</strong> You can ask us to access, correct or delete your data at any time via the contact page.</p>
  </>} />;
}
