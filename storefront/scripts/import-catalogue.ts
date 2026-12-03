/**
 * CLI catalogue import.
 *   npm run import:catalogue -- path/to/catalogue.xlsx [--dry-run]
 *   npm run import:catalogue -- --sheet <google-sheet-url-or-id> [--dry-run]
 */
import fs from "node:fs";
import { runImport, sheetsFromCsv, sheetsFromXlsx } from "../src/lib/importer";
import { fetchSpreadsheet } from "../src/lib/google";

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const sheetIdx = args.indexOf("--sheet");
  let report;
  if (sheetIdx >= 0) {
    const ref = args[sheetIdx + 1] ?? process.env.CATALOGUE_SPREADSHEET_ID;
    if (!ref) throw new Error("Pass --sheet <url|id> or set CATALOGUE_SPREADSHEET_ID");
    const { title, sheets } = await fetchSpreadsheet(ref);
    report = await runImport(sheets, { source: `google:${ref}`, spreadsheet: title, dryRun });
  } else {
    const file = args.find((a) => !a.startsWith("--"));
    if (!file) throw new Error("Usage: import-catalogue <file.xlsx|file.csv> | --sheet <id>");
    const buf = fs.readFileSync(file);
    const sheets = /\.csv$/i.test(file) ? sheetsFromCsv(buf.toString("utf8"), file) : await sheetsFromXlsx(buf);
    report = await runImport(sheets, { source: `file:${file}`, spreadsheet: file, dryRun });
  }
  console.log(JSON.stringify({ totals: report.totals, sheets: report.sheets.map((s) => ({ title: s.title, products: s.products, note: s.note })) }, null, 2));
}
main().catch((e) => { console.error(e.message); process.exit(1); });
