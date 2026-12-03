import { tzAbbr, zonedToUtc, utcToZoned } from "../src/lib/tz";
const winter = Date.UTC(2026, 11, 11, 15, 0), summer = Date.UTC(2027, 6, 9, 15, 0);
for (const z of ["America/New_York", "Europe/London", "Europe/Paris", "Europe/Rome", "Africa/Nairobi", "Asia/Seoul", "Asia/Tokyo", "America/Los_Angeles"])
  console.log(z.padEnd(20), tzAbbr(z, winter).padEnd(5), tzAbbr(z, summer).padEnd(5), new Intl.DateTimeFormat("en-GB", { timeZone: z, hour: "2-digit", minute: "2-digit" }).format(winter));
const t = zonedToUtc("2027-03-28T02:30", "Europe/Paris"); console.log("DST gap Paris 02:30 ->", new Date(t).toISOString());
const u = zonedToUtc("2026-12-11T18:00:30", "Africa/Nairobi"); console.log("Nairobi 18:00:30 ->", new Date(u).toISOString(), "roundtrip", utcToZoned(u, "Africa/Nairobi"));
const n = zonedToUtc("2026-11-01T01:30", "America/New_York"); console.log("NY fall-back 01:30 ->", new Date(n).toISOString());
