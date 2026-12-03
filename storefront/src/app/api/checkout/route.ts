import { NextResponse, type NextRequest } from "next/server";
import { getCart } from "@/lib/cart";
import { createCheckout, shopifyStatus } from "@/lib/shopify";
import { currentUser } from "@/lib/auth";
import { err, sameOrigin } from "@/lib/http";

/** Validates the cart server-side (store access, price, stock), then hands off to Shopify's hosted checkout.
 *  No order is created here — orders are recorded only from Shopify's verified order webhook. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return err("Forbidden", 403);
  const cart = await getCart();
  if (!cart.lines.length) return err("Your cart is empty.");
  const problems = cart.lines.filter((l) => l.problem);
  if (problems.length) return err(`${problems[0].product.name}: ${problems[0].problem}`, 409);
  if (!cart.valid) return err("Your cart contains items in different currencies.", 409);
  if (!shopifyStatus().storefront) return err("Checkout is not connected yet: the store owner must configure Shopify (SHOPIFY_STORE_DOMAIN and a Storefront API token). No payment has been taken.", 503);
  const unsynced = cart.lines.filter((l) => !l.variant.shopify_variant_id);
  if (unsynced.length) return err(`${unsynced.map((l) => l.product.name).join(", ")} ${unsynced.length === 1 ? "is" : "are"} not yet synced to Shopify. No payment has been taken.`, 503);
  try {
    const user = await currentUser();
    const url = await createCheckout(cart.lines.map((l) => ({ shopifyVariantId: l.variant.shopify_variant_id!, quantity: l.quantity })), user?.email);
    return NextResponse.json({ url });
  } catch (e) {
    console.error("[checkout]", e);
    return err("Checkout could not be started. No payment has been taken. Please try again.", 502);
  }
}
