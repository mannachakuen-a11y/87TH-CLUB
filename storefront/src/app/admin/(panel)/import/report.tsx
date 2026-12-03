import type { ImportReport } from "@/lib/importer";

export function ImportReportView({ report: r }: { report: ImportReport }) {
  const t = r.totals;
  const stats: [string, number][] = [
    ["Products found", t.found], ["Imported", t.imported], ["Created", t.created], ["Updated", t.updated], ["Missing images", t.missingImages],
    ["Missing prices", t.missingPrices], ["Missing sizes", t.missingSizes], ["Missing stock", t.missingStock], ["Needs review", t.needsReview],
    ["Duplicates in source", t.duplicatesInSource], ["Images retrieved", t.imagesDownloaded], ["Image failures", t.imageFailures],
  ];
  return (
    <div className="space-y-4">
      {r.dryRun && <p className="label text-signal">DRY RUN — NOTHING WAS CHANGED</p>}
      <p className="text-[12px] text-mute">Source: {r.spreadsheet}</p>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-6">
        {stats.map(([k, v]) => <div key={k} className="border border-line bg-white p-3"><p className="label text-[9px] text-mute">{k}</p><p className="font-display text-[28px] leading-none">{v}</p></div>)}
      </div>
      <details className="border border-line bg-white p-4" open>
        <summary className="label">TABS ({r.sheets.length})</summary>
        <table className="mt-3 w-full text-left text-[12px]"><tbody>
          {r.sheets.map((s) => (
            <tr key={s.title} className="border-t border-line align-top"><td className="py-2 pr-3 font-medium">{s.title}</td><td className="pr-3">{s.rows} rows</td>
              <td className="pr-3">{s.headerRow ? `header row ${s.headerRow}` : <span className="text-signal">{s.note}</span>}</td><td className="pr-3">{s.products} products</td>
              <td className="text-mute">{Object.entries(s.columns).map(([k, v]) => `${k}→${v}`).join(", ")}</td></tr>
          ))}
        </tbody></table>
      </details>
      {r.review.length > 0 && (
        <details className="border border-line bg-white p-4">
          <summary className="label">PRODUCTS REQUIRING REVIEW ({r.review.length})</summary>
          <table className="mt-3 w-full text-left text-[12px]"><tbody>
            {r.review.map((x, i) => (
              <tr key={i} className="border-t border-line align-top"><td className="py-2 pr-3">{x.productId ? <a href={`/admin/products/${x.productId}`} className="underline">{x.name}</a> : x.name}</td>
                <td className="pr-3 text-mute">{x.sheet} · row {x.row}</td><td><ul className="list-disc pl-4">{x.flags.map((f) => <li key={f}>{f}</li>)}</ul></td></tr>
            ))}
          </tbody></table>
        </details>
      )}
      {r.conflicts.length > 0 && (
        <details className="border border-line bg-white p-4"><summary className="label">CONFLICTS ({r.conflicts.length})</summary>
          <ul className="mt-3 space-y-1 text-[12px]">{r.conflicts.map((c, i) => <li key={i}><strong>{c.name}</strong> ({c.sheet} row {c.row}): {c.detail}</li>)}</ul></details>
      )}
      {r.skipped.length > 0 && (
        <details className="border border-line bg-white p-4"><summary className="label">SKIPPED ROWS ({r.skipped.length})</summary>
          <ul className="mt-3 space-y-1 text-[12px]">{r.skipped.map((s, i) => <li key={i}>{s.sheet} row {s.row}: “{s.text}” — {s.reason}</li>)}</ul></details>
      )}
      {r.imageFailures.length > 0 && (
        <details className="border border-line bg-white p-4"><summary className="label">IMAGE FAILURES ({r.imageFailures.length})</summary>
          <ul className="mt-3 space-y-1 text-[12px]">{r.imageFailures.map((f, i) => <li key={i} className="break-all"><strong>{f.name}</strong>: {f.url} — {f.error}</li>)}</ul></details>
      )}
    </div>
  );
}
