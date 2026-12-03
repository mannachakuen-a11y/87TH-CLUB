// Builds a TEST-ONLY spreadsheet that mimics a messy multi-tab catalogue.
// It exists to exercise the importer; none of this data is ever shipped.
import ExcelJS from "exceljs";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const out = process.argv[2] ?? "tests/fixtures";
fs.mkdirSync(out, { recursive: true });

async function png(label, shade) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000"><rect width="100%" height="100%" fill="#fff"/>
  <path d="M250 180 L330 140 Q400 190 470 140 L550 180 L650 300 L580 360 L560 330 L560 820 L240 820 L240 330 L220 360 L150 300 Z" fill="${shade}"/>
  <text x="400" y="930" font-family="Arial" font-size="40" text-anchor="middle" fill="#999">${label}</text></svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

const imgs = {};
for (const [k, c] of [["a-front", "#111"], ["a-back", "#333"], ["b-front", "#7a7a7a"], ["c-front", "#c9b27c"], ["d-front", "#2b3a55"]]) {
  imgs[k] = await png(`TEST ${k.toUpperCase()}`, c);
  fs.writeFileSync(path.join(out, `${k}.png`), imgs[k]);
}

const wb = new ExcelJS.Workbook();
const base = process.env.FIXTURE_IMG_BASE ?? "http://127.0.0.1:4599";

// Tab 1: banner rows, then header on row 4, hyperlinked photos
const s1 = wb.addWorksheet("MAIN");
s1.addRow(["TEST CATALOGUE — NOT REAL PRODUCTS"]);
s1.addRow([]);
s1.addRow(["Use for automated QA only"]);
s1.addRow(["Product Name", "Brand", "Category", "Price (KES)", "Sizes", "Colour", "Stock", "SKU", "Photos", "Description"]);
s1.addRow(["Test Field Jacket", "TESTBRAND", "Jackets", "12,500", "S, M, L", "Black", "S:2, M:1, L:0", "TST-001",
  { text: "photo", hyperlink: `${base}/a-front.png` }, "Test garment used to verify the importer."]);
s1.getCell("I5").value = { text: "photo", hyperlink: `${base}/a-front.png` };
s1.addRow(["Test Field Jacket", "TESTBRAND", "Jackets", "12,500", "S, M, L", "Black", "S:2, M:1, L:0", "TST-001", { text: "back", hyperlink: `${base}/a-back.png` }, ""]);
s1.addRow(["HOODS"]); // section heading
s1.addRow(["Test Hood", "OTHERBRAND", "", "KSh 6,000", "M / L", "Grey", "4", "", { text: "photo", hyperlink: `${base}/b-front.png` }, ""]);
s1.addRow(["Test Cap", "TESTBRAND", "", "3500", "One Size", "Sand", "3", "TST-CAP", { text: "photo", hyperlink: `${base}/c-front.png` }, ""]);
s1.addRow(["Test Tee No Price", "TESTBRAND", "T-Shirts", "", "M", "White", "5", "", "", ""]);

// Tab 2: different header layout + embedded image + USD price
const s2 = wb.addWorksheet("Second Tab");
s2.addRow(["Names", "Photos", "Prices", "Notes"]);
s2.addRow(["Test Overshirt", "", "USD 80", "imported from second tab"]);
const id = wb.addImage({ buffer: imgs["d-front"], extension: "png" });
s2.addImage(id, { tl: { col: 1, row: 1 }, ext: { width: 60, height: 75 } });

// Tab 3: no header at all
const s3 = wb.addWorksheet("Notes");
s3.addRow(["random notes, no products here"]);

await wb.xlsx.writeFile(path.join(out, "test-catalogue.xlsx"));
console.log("fixture written", out);
