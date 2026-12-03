"use client";
import { useActionState } from "react";
import { importAction, type ImportState } from "../../actions";
import { ImportReportView } from "./report";

export function ImportForm({ googleReady, defaultSheet }: { googleReady: boolean; defaultSheet: string }) {
  const [state, action, pending] = useActionState(importAction, null as ImportState);
  return (
    <>
      <form action={action} className="grid gap-4 border border-line bg-white p-5 md:grid-cols-2">
        <label className="block">
          <span className="label mb-1 block text-[10px] text-mute">Spreadsheet file (.xlsx or .csv)</span>
          <input type="file" name="file" accept=".xlsx,.csv" className="text-[12px]" />
        </label>
        <label className="block">
          <span className="label mb-1 block text-[10px] text-mute">— or Google Sheets URL / ID {googleReady ? "" : "(requires Google credentials on the server)"}</span>
          <input name="sheet" defaultValue={defaultSheet} disabled={!googleReady} placeholder="https://docs.google.com/spreadsheets/d/…" className="field" />
        </label>
        <div className="flex items-center gap-4 md:col-span-2">
          <label className="flex items-center gap-2"><input type="checkbox" name="dry_run" /> Dry run (report only, change nothing)</label>
          <button className="btn" disabled={pending}>{pending ? "IMPORTING… (images can take a while)" : "RUN IMPORT"}</button>
        </div>
      </form>
      {state?.error && <p role="alert" className="mt-4 border border-signal/40 bg-signal/5 p-4 text-signal">{state.error}</p>}
      {state?.report && <div className="mt-6" data-testid="import-result"><ImportReportView report={state.report} /></div>}
    </>
  );
}
