"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main" className="flex min-h-[60vh] flex-col items-center justify-center gap-5 px-6 text-center">
      <h1 className="font-display text-[56px] leading-none">SOMETHING WENT WRONG</h1>
      <p className="text-mute">Please try again.</p>
      <button onClick={reset} className="btn">RETRY</button>
    </main>
  );
}
