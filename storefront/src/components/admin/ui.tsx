export function PageHead({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <h1 className="font-display text-[40px] leading-none">{title}</h1>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
export function Card({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`border border-line bg-white p-5 ${className}`}>
      {title && <h2 className="label mb-4 text-mute">{title}</h2>}
      {children}
    </section>
  );
}
export function Stat({ label, value, tone }: { label: string; value: React.ReactNode; tone?: "red" }) {
  return (
    <div className="border border-line bg-white p-4">
      <p className="label text-[10px] text-mute">{label}</p>
      <p className={`font-display mt-2 text-[34px] leading-none ${tone === "red" ? "text-signal" : ""}`}>{value}</p>
    </div>
  );
}
export function Badge({ children, tone = "default" }: { children: React.ReactNode; tone?: "default" | "red" | "dark" | "muted" }) {
  const c = { default: "bg-chip text-ink", red: "bg-signal text-white", dark: "bg-ink text-white", muted: "bg-paper text-mute" }[tone];
  return <span className={`label inline-block px-1.5 py-0.5 text-[9px] ${c}`}>{children}</span>;
}
export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="label mb-1 block text-[10px] text-mute">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-mute">{hint}</span>}
    </label>
  );
}
export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "ok"; children: React.ReactNode }) {
  const c = { info: "border-line bg-white", warn: "border-signal/40 bg-signal/5", ok: "border-ink bg-white" }[tone];
  return <div className={`border p-4 text-[13px] ${c}`}>{children}</div>;
}
