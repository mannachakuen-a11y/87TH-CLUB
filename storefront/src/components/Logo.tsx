/* Renders the original supplied SVG files unchanged (no redraw, no recolour). */
type Variant = "black" | "white" | "red";
const WORDMARK_RATIO = 264.76 / 48.64;

export function Wordmark({ variant = "black", height = 18, className = "" }: { variant?: Variant; height?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/brand/87th-club-logo-${variant}.svg`} alt="THE 87TH CLUB" width={Math.round(height * WORDMARK_RATIO)} height={height} className={className} style={{ height, width: "auto" }} />
  );
}

export function Emblem({ size = 40, className = "" }: { size?: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/brand/87th-club-logo.svg" alt="THE 87TH CLUB emblem" width={size} height={size} className={className} />;
}
