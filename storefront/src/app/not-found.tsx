import Link from "next/link";
import { Emblem } from "@/components/Logo";

export default function NotFound() {
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <Emblem size={56} />
      <h1 className="font-display text-[clamp(48px,8vw,120px)] leading-[0.85]">NOT FOUND</h1>
      <p className="text-mute">This page doesn&apos;t exist, or isn&apos;t available right now.</p>
      <Link href="/" className="btn">BACK TO THE CLUB</Link>
    </main>
  );
}
