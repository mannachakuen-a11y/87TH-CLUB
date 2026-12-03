import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { googleConfigured } from "@/lib/google";
import { Card, Notice, PageHead } from "@/components/admin/ui";
import { ImportForm } from "./form";
import { ImportReportView } from "./report";
import type { ImportReport } from "@/lib/importer";

export default async function ImportPage() {
  await requireAdmin();
  const runs = db().prepare("SELECT * FROM import_runs ORDER BY id DESC LIMIT 10").all() as { id: number; source: string; started_at: number; ok: number; report: string }[];
  const last = runs.find((r) => r.ok);
  return (
    <>
      <PageHead title="CATALOGUE IMPORT" />
      <div className="mb-4 space-y-2">
        <Notice>
          Imports every tab of the product spreadsheet. Re-running is safe: products are matched by SKU (or brand + name + colour) and updated, never duplicated.
          Missing prices, sizes, stock or images are <strong>flagged for review</strong>, never invented. Products without a price or photo are imported as drafts.
        </Notice>
        {!googleConfigured() && <Notice tone="warn">Direct Google Sheets access is not configured on the server (GOOGLE_SERVICE_ACCOUNT_JSON). Use <strong>File → Download → Microsoft Excel (.xlsx)</strong> in Google Sheets and upload it below — every tab, hyperlink and embedded image is read from the file.</Notice>}
      </div>
      <ImportForm googleReady={googleConfigured()} defaultSheet={process.env.CATALOGUE_SPREADSHEET_ID ?? ""} />
      {last && (
        <div className="mt-8"><h2 className="label mb-3 text-mute">LAST SUCCESSFUL IMPORT — {new Date(last.started_at).toLocaleString("en-GB")}</h2><ImportReportView report={JSON.parse(last.report) as ImportReport} /></div>
      )}
      <Card title="HISTORY" className="mt-8">
        {!runs.length ? <p className="text-mute">No imports yet.</p> : (
          <table className="w-full text-left text-[12px]"><tbody>
            {runs.map((r) => { const rep = JSON.parse(r.report); return (
              <tr key={r.id} className="border-t border-line"><td className="py-2">{new Date(r.started_at).toLocaleString("en-GB")}</td><td className="break-all">{r.source}</td>
                <td>{r.ok ? `${rep.totals?.imported ?? 0} imported · ${rep.totals?.needsReview ?? 0} to review` : <span className="text-signal">{rep.error}</span>}</td></tr>
            ); })}
          </tbody></table>
        )}
      </Card>
    </>
  );
}
