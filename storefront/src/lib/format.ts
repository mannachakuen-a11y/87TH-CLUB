const PREFIX: Record<string, string> = { KES: "KSh ", USD: "$", EUR: "€", GBP: "£", CNY: "¥", JPY: "¥" };

export function formatMoney(minor: number | null | undefined, currency = "KES"): string {
  if (minor == null) return "PRICE TBC";
  const major = minor / 100;
  const whole = Number.isInteger(major);
  const n = major.toLocaleString("en-US", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 });
  const p = PREFIX[currency.toUpperCase()];
  return p ? `${p}${n}` : `${currency.toUpperCase()} ${n}`;
}

export function slugify(s: string): string {
  return s
    .normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "item";
}

export function sizeLabel(size: string): string {
  const k = size.trim().toUpperCase();
  return ({ XXS: "XX-SMALL", XS: "X-SMALL", S: "SMALL", M: "MEDIUM", L: "LARGE", XL: "X-LARGE", XXL: "2X-LARGE", "2XL": "2X-LARGE", XXXL: "3X-LARGE", "3XL": "3X-LARGE", OS: "ONE SIZE" } as Record<string, string>)[k] ?? k;
}

export function pad(n: number, w = 3) { return String(n).padStart(w, "0"); }
