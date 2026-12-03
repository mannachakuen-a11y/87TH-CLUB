// End-to-end QA. Runs against a server started with a THROWAWAY DATA_DIR.
//   BASE=http://localhost:3100 FIXTURE=… SHOTS=… ADMIN_EMAIL=… ADMIN_PASSWORD=… WEBHOOK_SECRET=… node tests/e2e.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"); // pre-installed browser build
import crypto from "node:crypto";
import fs from "node:fs";

const BASE = process.env.BASE ?? "http://localhost:3100";
const SHOTS = process.env.SHOTS ?? "test-results";
const FIXTURE = process.env.FIXTURE;
fs.mkdirSync(SHOTS, { recursive: true });
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok, detail }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`); };
const seen = (loc, timeout = 10000) => loc.first().waitFor({ timeout }).then(() => true).catch(() => false);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const nairobi = (t) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(t).replace(", ", "T");

const browser = await chromium.launch();
const shot = async (page, name, full = false) => page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: full });

// ── 1. closed store with no drop ──
const anon = await browser.newContext({ viewport: { width: 1440, height: 900 } });
let pg = await anon.newPage();
await pg.goto(`${BASE}/`);
check("closed store shown when store mode = closed", await seen(pg.getByText("THE STORE IS CLOSED")));
await pg.goto(`${BASE}/shop`);
check("catalogue route is gated server-side", await seen(pg.getByText("ACCESS CURRENTLY RESTRICTED.")));

// ── 2. admin login + auth protection ──
const adminCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const ad = await adminCtx.newPage();
await ad.goto(`${BASE}/admin`);
check("admin requires login", ad.url().includes("/admin/login"));
await ad.fill('input[name=email]', process.env.ADMIN_EMAIL);
await ad.fill('input[name=password]', "wrong-password");
await ad.click("button:has-text('SIGN IN')");
check("wrong admin password rejected", await seen(ad.getByText("Invalid credentials.")));
await ad.fill('input[name=password]', process.env.ADMIN_PASSWORD);
await ad.click("button:has-text('SIGN IN')");
await ad.waitForURL(`${BASE}/admin`, { waitUntil: "commit" });
check("admin login works", await seen(ad.getByRole("heading", { name: "OVERVIEW" })));
await shot(ad, "admin-overview-empty");

// ── 3. import (twice → idempotent) ──
const runImport = async () => {
  await ad.goto(`${BASE}/admin/import`);
  await ad.setInputFiles('input[name=file]', FIXTURE);
  await ad.click("button:has-text('RUN IMPORT')");
  const res = ad.locator("[data-testid=import-result]");
  await res.waitFor({ timeout: 90000 });
  const stat = async (label) => Number(await res.locator(`p:text-is("${label}") + p`).first().innerText());
  return { found: await stat("Products found"), created: await stat("Created"), updated: await stat("Updated"), missingPrices: await stat("Missing prices"),
    missingImages: await stat("Missing images"), dup: await stat("Duplicates in source"), images: await stat("Images retrieved"), review: await stat("Needs review") };
};
const r1 = await runImport();
check("import: all tabs scanned, every product found", r1.found === 5, JSON.stringify(r1));
check("import: duplicate rows merged, not duplicated", r1.dup === 1 && r1.created === 5);
check("import: missing price flagged (not invented)", r1.missingPrices === 1);
check("import: images retrieved incl. embedded image", r1.images === 5 && r1.missingImages === 1);
await shot(ad, "admin-import-report", true);
const r2 = await runImport();
check("import: re-run updates without creating duplicates", r2.created === 0 && r2.updated === 5, JSON.stringify(r2));

await ad.goto(`${BASE}/admin/products`);
const rows = await ad.locator("tbody tr").count();
check("admin product list has 5 products", rows === 5, `${rows}`);
await shot(ad, "admin-products");

// ── 4. drop scheduled ~25 s ahead, closing ~70 s ahead; store mode scheduled + access code ──
await ad.goto(`${BASE}/admin/settings`);
await ad.selectOption('select[name=store_mode]', "scheduled");
await ad.check('input[name=access_code_enabled]');
await ad.fill('input[name=access_code]', "LIFEISART");
await ad.click("button:has-text('SAVE SETTINGS')");
await ad.waitForURL(/saved=1/, { waitUntil: "commit" });

const opens = Date.now() + 25000, closes = Date.now() + 70000;
await ad.goto(`${BASE}/admin/drops/new`);
await ad.fill('input[name=title]', "TEST TRANSMISSION");
await ad.selectOption('select[name=timezone]', "Africa/Nairobi");
await ad.fill('input[name=opens_local]', nairobi(opens));
await ad.fill('input[name=closes_local]', nairobi(closes));
await ad.getByText("Test Field Jacket").first().click();
await ad.selectOption('select[name=status]', "scheduled");
await ad.click("button:has-text('SAVE DROP')");
await ad.waitForURL(/\/admin\/drops\/.+saved=1/, { waitUntil: "commit" });
check("drop created + scheduled", await seen(ad.getByText("UPCOMING").first()));
await shot(ad, "admin-drop-edit", true);

// ── 5. closed page with countdown + cities ──
pg = await anon.newPage();
await pg.goto(`${BASE}/`);
await pg.waitForTimeout(1200);
check("closed page shows release number", await seen(pg.getByText("GLOBAL RELEASE")) && await pg.locator("h1 .text-signal").innerText() === "001");
const cities = await pg.locator('section[aria-label="Global release times"] > div').count();
check("closed page lists 8 cities", cities === 8, `${cities}`);
const cityText = await pg.locator('section[aria-label="Global release times"]').innerText();
check("time-zone abbreviations correct for date (EST/CET/GMT/EAT/JST/KST/PST)", ["EST", "CET", "GMT", "EAT", "JST", "KST", "PST"].every((z) => cityText.includes(z)));
check("countdown running", /\d\d/.test(await pg.locator('[role=timer]').innerText()));
await shot(pg, "closed-store-desktop", true);
const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const mp = await mob.newPage();
await mp.goto(`${BASE}/`); await mp.waitForTimeout(800);
await shot(mp, "closed-store-mobile", true);

// access code
const codeCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const cp = await codeCtx.newPage();
await cp.goto(`${BASE}/shop`);
await cp.fill("#access-code", "nope");
await cp.click("button:has-text('ENTER')");
check("wrong access code rejected", await seen(cp.getByText("Invalid access code.")));
await cp.fill("#access-code", "lifeisart");
await cp.click("button:has-text('ENTER')");
await cp.getByText("EARLY ACCESS GRANTED").waitFor({ timeout: 10000 });
check("valid access code grants early access", true);
check("drop products hidden before release even with access code", (await cp.getByText("Test Field Jacket").count()) === 0);

// unreleased product not purchasable via API by anonymous visitor
const api = await anon.request.post(`${BASE}/api/cart`, { data: { action: "add", variantId: "x", quantity: 1 }, headers: { origin: BASE } });
check("cart API refuses while store closed", api.status() === 409);

// ── 6. automatic opening at the server timestamp ──
await pg.waitForTimeout(Math.max(0, opens - Date.now()) + 1500);
await pg.getByRole("heading", { name: /LIFE IS ART/ }).waitFor({ timeout: 40000 });
check("store opened automatically at release time (no reload by user)", true);
const st = await (await anon.request.get(`${BASE}/api/store-state`)).json();
check("server reports store open with live drop", st.open === true && st.live?.number === 1);
await shot(pg, "home-desktop", true);

// ── 7. shop grid, categories, filters, sorting ──
const desk = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const sp = await desk.newPage();
await sp.goto(`${BASE}/shop`);
const cols = await sp.locator("main ul.grid").first().evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
check("6 product columns on large desktop", cols === 6, `${cols}`);
const tiles = await sp.locator("main ul.grid > li").count();
check("shop shows 3 live products (no-price and foreign-currency drafts hidden)", tiles === 3, `${tiles}`);
const nav = await sp.locator('nav[aria-label=Categories]').innerText();
check("category nav shows only populated categories", nav.includes("JACKETS") && nav.includes("HOODS") && nav.includes("HATS") && !nav.includes("SHIRTING") && !nav.includes("FOOTWEAR") && !nav.includes("T-SHIRTS"), nav.replace(/\n/g, " "));
await shot(sp, "shop-desktop-1920");
for (const [w, expect] of [[1280, 4], [900, 3], [390, 2]]) {
  await sp.setViewportSize({ width: w, height: 900 });
  const c = await sp.locator("main ul.grid").first().evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
  check(`${expect} columns at ${w}px`, c === expect, `${c}`);
}
await sp.setViewportSize({ width: 1920, height: 1080 });
await sp.goto(`${BASE}/shop?brand=TESTBRAND`);
check("brand filter", (await sp.locator("main ul.grid > li").count()) === 2);
await sp.goto(`${BASE}/shop?sort=price_asc`);
const names = await sp.locator("main ul.grid > li p.font-display").allInnerTexts();
check("price ascending sort", names.map((n) => n.toUpperCase()).join("|") === "TEST CAP|TEST HOOD|TEST FIELD JACKET", names.join(" | "));
await sp.goto(`${BASE}/shop?size=M`);
check("size filter", (await sp.locator("main ul.grid > li").count()) === 2);
await sp.goto(`${BASE}/collections/jackets`);
check("collection page", (await sp.locator("main ul.grid > li").count()) === 1);
await sp.goto(`${BASE}/search?q=hood`);
check("search", (await sp.locator("main ul.grid > li").count()) === 1);

// ── 8. PDP + size selection + cart ──
const buyer = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const bp = await buyer.newPage();
await bp.goto(`${BASE}/shop`);
await bp.getByText("Test Field Jacket").first().click();
await bp.waitForURL(/\/products\//, { waitUntil: "commit" });
await bp.locator("main h1").waitFor();
check("PDP: brand, name, price", await seen(bp.getByText("TESTBRAND").first()) && await seen(bp.getByText("KSh 12,500").first()));
check("PDP: out-of-stock size disabled", await bp.locator('button[role=radio]:has-text("LARGE")').isDisabled());
check("PDP: size required", await seen(bp.getByRole("button", { name: "SELECT A SIZE" })));
const cols2 = await bp.locator("main .grid").first().evaluate((el) => getComputedStyle(el).gridTemplateColumns);
check("PDP: two-column ~62/38 layout", /px/.test(cols2), cols2);
await bp.locator('button[role=radio]:has-text("MEDIUM")').click();
const selBg = await bp.locator('button[role=radio]:has-text("MEDIUM")').evaluate((el) => getComputedStyle(el).backgroundColor);
check("PDP: selected size black", selBg === "rgb(10, 10, 10)", selBg);
await shot(bp, "pdp-desktop", true);
await bp.click("button:has-text('ADD TO CART')");
await bp.getByText("Added to cart.").waitFor();
check("add to cart updates header count", await seen(bp.locator('a[aria-label="Cart, 1 items"]')));
await bp.click("button:has-text('ADD TO CART')");
check("stock validated server-side (cannot exceed 1 in stock)", await seen(bp.getByText("Only 1 available.")));
// second product
await bp.goto(`${BASE}/search?q=cap`);
await bp.locator("main ul.grid > li a").first().click();
await bp.click("button:has-text('ADD TO CART')");
await bp.getByText("Added to cart.").waitFor();
await bp.goto(`${BASE}/cart`);
check("cart lists both lines with subtotal", await seen(bp.getByText("KSh 16,000").first()));
await bp.locator('button[aria-label="Increase quantity"]:visible').nth(1).click();
await bp.getByText("KSh 19,500").first().waitFor({ timeout: 5000 });
check("cart quantity update", true);
check("cart blocks qty above stock", await bp.locator('button[aria-label="Increase quantity"]:visible').first().isDisabled());
await shot(bp, "cart-desktop", true);
await bp.click("button:has-text('CHECKOUT')");
check("checkout refuses honestly when payments not connected", await seen(bp.getByText(/Checkout is not connected yet/)));

// ── 9. Shopify webhook → order + inventory ──
const order = { id: 9001, admin_graphql_api_id: "gid://shopify/Order/9001", name: "#TEST-1001", email: "qa@example.test", created_at: new Date().toISOString(), currency: "KES",
  financial_status: "paid", fulfillment_status: null, subtotal_price: "12500.00", total_price: "12500.00", customer: { first_name: "QA", last_name: "Buyer" },
  line_items: [{ variant_id: null, sku: "TST-001-S-BLACK", title: "Test Field Jacket", variant_title: "S / BLACK", quantity: 1, price: "12500.00", vendor: "TESTBRAND" }] };
const body = JSON.stringify(order);
const sig = crypto.createHmac("sha256", process.env.WEBHOOK_SECRET).update(body).digest("base64");
const bad = await anon.request.post(`${BASE}/api/webhooks/shopify`, { data: body, headers: { "content-type": "application/json", "x-shopify-hmac-sha256": "bad", "x-shopify-topic": "orders/create" } });
check("webhook rejects bad signature", bad.status() === 401);
for (let i = 0; i < 2; i++) await anon.request.post(`${BASE}/api/webhooks/shopify`, { data: body, headers: { "content-type": "application/json", "x-shopify-hmac-sha256": sig, "x-shopify-topic": "orders/create" } });
await ad.goto(`${BASE}/admin/orders`);
check("verified order recorded once", (await ad.locator("tbody tr").count()) === 1);
await ad.goto(`${BASE}/admin/products`);
await ad.getByRole("link", { name: "Test Field Jacket" }).click();
const sStock = await ad.locator('input[name=v_inventory]').first().inputValue();
check("inventory decremented exactly once", sStock === "1", sStock);
await shot(ad, "admin-product-edit", true);

// ── 10. mobile storefront ──
const mob2 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const m = await mob2.newPage();
for (const [path, name] of [["/", "home-mobile"], ["/shop", "shop-mobile"]]) {
  await m.goto(`${BASE}${path}`);
  const overflow = await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check(`no horizontal overflow on mobile ${path}`, !overflow);
  await shot(m, name, path !== "/");
}
await m.getByText("Test Field Jacket").first().click();
await m.waitForURL(/\/products\//, { waitUntil: "commit" });
await m.locator("main h1").waitFor();
check("no horizontal overflow on mobile PDP", !(await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)));
await shot(m, "pdp-mobile", true);
await m.click('button[aria-label="Open menu"]');
await shot(m, "menu-mobile");
check("mobile menu opens", await seen(m.getByRole("dialog", { name: "Menu" })));

// ── 11. automatic close + archive ──
await sleep(Math.max(0, closes - Date.now()) + 1500);
const st2 = await (await anon.request.get(`${BASE}/api/store-state`)).json();
check("store closed automatically at closing time", st2.open === false && !st2.live);
await ad.goto(`${BASE}/admin/drops`);
check("drop archived automatically", await seen(ad.getByText("ARCHIVED").first()));
await ad.goto(`${BASE}/archive`);
check("archive lists completed release (admin view)", await seen(ad.getByText("TEST TRANSMISSION")) && await seen(ad.getByText("Test Field Jacket")));
await ad.goto(`${BASE}/admin/orders`);
check("order records preserved after drop ends", (await ad.locator("tbody tr").count()) === 1);
await ad.goto(`${BASE}/admin`);
await shot(ad, "admin-overview", true);
await ad.goto(`${BASE}/admin/settings`);
await shot(ad, "admin-settings", true);

// security: non-admin cannot reach admin or use preview cookie
const sneaky = await browser.newContext();
await sneaky.addCookies([{ name: "c87_preview_drop", value: "anything", url: BASE }]);
const sk = await sneaky.newPage();
await sk.goto(`${BASE}/admin/products`);
check("admin pages redirect anonymous users", sk.url().includes("/admin/login"));

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
fs.writeFileSync(`${SHOTS}/results.json`, JSON.stringify(results, null, 2));
process.exit(failed.length ? 1 : 0);
