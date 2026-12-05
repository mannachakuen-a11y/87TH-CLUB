import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { getStoreState } from "@/lib/drops";
import { shopifyStatus } from "@/lib/shopify";
import { googleConfigured } from "@/lib/google";
import { Card, Field, Notice, PageHead } from "@/components/admin/ui";
import { saveSettingsAction, testShopifyAction } from "../../actions";

const Ok = ({ on }: { on: boolean }) => <span className={on ? "" : "text-signal"}>{on ? "configured" : "not configured"}</span>;

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; shopify?: string }> }) {
  await requireAdmin();
  const s = getSettings();
  const st = await getStoreState();
  const sh = shopifyStatus();
  const sp = await searchParams;
  const test = sp.shopify ? (JSON.parse(sp.shopify) as { storefront: string; admin: string }) : null;
  return (
    <>
      <PageHead title="STORE SETTINGS" />
      {sp.saved && <div className="mb-4"><Notice tone="ok">Settings saved.</Notice></div>}
      <form action={saveSettingsAction} className="grid gap-4 xl:grid-cols-2">
        <Card title="STORE ACCESS">
          <div className="space-y-3">
            <Field label="Store mode" hint="Scheduled: the store opens automatically while a drop is live and closes when it ends.">
              <select name="store_mode" defaultValue={s.store_mode} className="field">
                <option value="scheduled">Scheduled — open only during live drops</option>
                <option value="open">Open — always open</option>
                <option value="closed">Closed — show the release page</option>
              </select>
            </Field>
            <p className="text-[12px]">Right now: <strong>{st.open ? "OPEN" : "CLOSED"}</strong> to the public.</p>
            <label className="flex items-center gap-2"><input type="checkbox" name="access_code_enabled" defaultChecked={s.access_code_enabled} /> Enable access code on the closed page</label>
            <Field label={s.access_code_hash ? "Change access code (leave blank to keep the current one)" : "Access code"} hint="Stored hashed. Visitors with a valid code can browse and buy while the store is closed.">
              <input name="access_code" autoComplete="off" className="field uppercase" />
            </Field>
          </div>
        </Card>
        <Card title="ANNOUNCEMENT BAR">
          <label className="mb-3 flex items-center gap-2"><input type="checkbox" name="announcement_enabled" defaultChecked={s.announcement_enabled} /> Show announcement</label>
          <input name="announcement" defaultValue={s.announcement} className="field" placeholder="e.g. RELEASE 002 — FRIDAY 18:00 EAT" />
        </Card>
        <Card title="PASSWORD PAGE PHOTO">
          {s.closed_bg_image && <p className="mb-2 text-[12px]">Current image: <a href={s.closed_bg_image} className="underline" target="_blank">{s.closed_bg_image}</a> <label className="ml-2"><input type="checkbox" name="closed_bg_clear" /> remove</label></p>}
          <Field label="Photograph (cut-out portrait works best)"><input type="file" name="closed_bg_image" accept="image/jpeg,image/png,image/webp,image/avif" className="text-[12px]" /></Field>
          <p className="mt-2 text-[11px] text-mute">With a photo the password page uses the grey photographic layout; without one it uses the black layout. A drop&apos;s artwork is used when no photo is set. Only upload images you have the rights to use.</p>
        </Card>
        <Card title="CAMPAIGN ARTWORK (HOMEPAGE HERO)">
          {s.hero_image && <p className="mb-2 text-[12px]">Current image: <a href={s.hero_image} className="underline" target="_blank">{s.hero_image}</a> <label className="ml-2"><input type="checkbox" name="hero_clear" /> remove</label></p>}
          <Field label="Hero photograph"><input type="file" name="hero_image" accept="image/jpeg,image/png,image/webp,image/avif" className="text-[12px]" /></Field>
          <div className="mt-3">
            {s.hero_video && <p className="mb-2 text-[12px]">Current video: {s.hero_video} <label className="ml-2"><input type="checkbox" name="video_clear" /> remove</label></p>}
            <Field label="Hero video (MP4, optional)"><input type="file" name="hero_video" accept="video/mp4" className="text-[12px]" /></Field>
          </div>
          <p className="mt-2 text-[11px] text-mute">Without a hero image the homepage uses the live drop&apos;s artwork, or a typographic hero.</p>
        </Card>
        <Card title="COMMERCE">
          <div className="grid gap-3 md:grid-cols-3">
            <Field label="Store currency"><input name="currency" defaultValue={s.currency} maxLength={3} className="field uppercase" /></Field>
            <Field label="New arrivals window (days)"><input name="new_arrivals_days" type="number" min={1} defaultValue={s.new_arrivals_days} className="field" /></Field>
            <Field label="Low-stock threshold"><input name="low_stock_threshold" type="number" min={0} defaultValue={s.low_stock_threshold} className="field" /></Field>
          </div>
          <div className="mt-3 grid gap-3">
            <Field label="Shipping policy (shown on /shipping and product pages)"><textarea name="shipping_note" rows={4} defaultValue={s.shipping_note} className="field" /></Field>
            <Field label="Returns policy (shown on /returns)"><textarea name="returns_note" rows={4} defaultValue={s.returns_note} className="field" /></Field>
          </div>
          <p className="mt-2 text-[11px] text-mute">Shipping rates and payment methods are configured in Shopify and applied at checkout.</p>
        </Card>
        <Card title="SOCIAL & CONTACT">
          <div className="grid gap-3">
            <Field label="Instagram URL"><input name="instagram_url" type="url" defaultValue={s.instagram_url} className="field" /></Field>
            <Field label="TikTok URL"><input name="tiktok_url" type="url" defaultValue={s.tiktok_url} className="field" /></Field>
            <Field label="Contact email"><input name="contact_email" type="email" defaultValue={s.contact_email} className="field" /></Field>
          </div>
        </Card>
        <Card title="CITY DIRECTORY (CLOSED PAGE)">
          <Field label="Cities (JSON)" hint='[{"name":"NAIROBI","timeZone":"Africa/Nairobi","lat":-1.2921,"lng":36.8219}, …] — IANA time-zone names.'>
            <textarea name="cities" rows={10} defaultValue={JSON.stringify(s.cities, null, 1)} className="field font-mono text-[11px]" />
          </Field>
        </Card>
        <div className="xl:col-span-2"><button className="btn">SAVE SETTINGS</button></div>
      </form>

      <Card title="INTEGRATIONS" className="mt-6">
        <ul className="space-y-1 text-[12px]">
          <li>Shopify Storefront API (checkout): <Ok on={sh.storefront} /> {sh.domain && <span className="text-mute">— {sh.domain}</span>}</li>
          <li>Shopify Admin API (product &amp; stock sync): <Ok on={sh.admin} /></li>
          <li>Shopify inventory location: <Ok on={sh.location} /></li>
          <li>Shopify order webhooks: <Ok on={sh.webhooks} /></li>
          <li>Google Sheets / Drive (catalogue import): <Ok on={googleConfigured()} /></li>
        </ul>
        <form action={testShopifyAction} className="mt-3"><button className="btn-ghost" disabled={!sh.storefront && !sh.admin}>TEST SHOPIFY CONNECTION</button></form>
        {test && <p className="mt-2 text-[12px]">Storefront: {test.storefront}<br />Admin: {test.admin}</p>}
        <p className="mt-3 text-[11px] text-mute">Credentials are server environment variables (see .env.example) and are never sent to the browser.</p>
      </Card>
    </>
  );
}
