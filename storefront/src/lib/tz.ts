/** Time-zone helpers built on Intl (IANA database → correct DST handling). */
const FALLBACK: Record<string, [string, string]> = {
  "Africa/Nairobi": ["EAT", "EAT"], "Asia/Tokyo": ["JST", "JST"], "Asia/Seoul": ["KST", "KST"],
  "Europe/Paris": ["CET", "CEST"], "Europe/Rome": ["CET", "CEST"], "Europe/Berlin": ["CET", "CEST"],
  "Europe/London": ["GMT", "BST"], "Asia/Shanghai": ["CST", "CST"], "Asia/Dubai": ["GST", "GST"], "Africa/Lagos": ["WAT", "WAT"],
  "Africa/Johannesburg": ["SAST", "SAST"], "Australia/Sydney": ["AEST", "AEDT"],
};

export function tzOffsetMinutes(timeZone: string, t: number): number {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
    .formatToParts(t).map((x) => [x.type, x.value]));
  const asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return Math.round((asUTC - Math.floor(t / 1000) * 1000) / 60000);
}

export function tzAbbr(timeZone: string, t: number): string {
  for (const loc of ["en-US", "en-GB"]) {
    const n = new Intl.DateTimeFormat(loc, { timeZone, timeZoneName: "short" }).formatToParts(t).find((x) => x.type === "timeZoneName")?.value;
    if (n && !/^(GMT|UTC)[+-]/.test(n)) return n;
  }
  const fb = FALLBACK[timeZone];
  if (fb) {
    const jan = tzOffsetMinutes(timeZone, Date.UTC(new Date(t).getUTCFullYear(), 0, 1));
    return tzOffsetMinutes(timeZone, t) !== jan ? fb[1] : fb[0];
  }
  const o = tzOffsetMinutes(timeZone, t);
  return `UTC${o >= 0 ? "+" : "-"}${String(Math.floor(Math.abs(o) / 60)).padStart(2, "0")}:${String(Math.abs(o) % 60).padStart(2, "0")}`;
}

/** Convert a wall-clock time in a zone ("2026-12-11T18:00") to a UTC timestamp. */
export function zonedToUtc(local: string, timeZone: string): number {
  const [d, tm = "00:00"] = local.split("T");
  const [y, mo, da] = d.split("-").map(Number);
  const [h, mi, sec = 0] = tm.split(":").map(Number);
  const guess = Date.UTC(y, mo - 1, da, h, mi, sec);
  let t = guess - tzOffsetMinutes(timeZone, guess) * 60000;
  t = guess - tzOffsetMinutes(timeZone, t) * 60000; // second pass settles DST boundaries
  return t;
}

/** UTC timestamp → "YYYY-MM-DDTHH:mm" wall-clock in zone (for datetime-local inputs). */
export function utcToZoned(t: number, timeZone: string): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
    .formatToParts(t).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}${p.second !== "00" ? `:${p.second}` : ""}`;
}

export function fmtCoord(lat: number, lng: number) {
  return `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? "N" : "S"}, ${Math.abs(lng).toFixed(4)}° ${lng >= 0 ? "E" : "W"}`;
}
