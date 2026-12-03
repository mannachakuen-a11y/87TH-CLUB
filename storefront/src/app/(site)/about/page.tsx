import type { Metadata } from "next";
import { Emblem } from "@/components/Logo";

export const metadata: Metadata = { title: "About", description: "THE 87TH CLUB — a shared cultural space. Fashion, art, music, culture, creativity, individuality." };

const VALUES = [
  ["01", "AUTHENTICITY", "Realness in every expression. No performance, no pretence."],
  ["02", "INDIVIDUALITY", "Your style is yours alone. Unique, personal, unrepeatable."],
  ["03", "CULTURE", "Rooted in community, heritage, and the living world around us."],
  ["04", "CREATIVITY", "Innovation through art. Push boundaries, make something new."],
];

export default function About() {
  return (
    <article className="mx-auto max-w-[1920px] px-4 pt-10 md:px-6">
      <Emblem size={56} />
      <h1 className="font-display mt-8 text-[clamp(64px,13vw,220px)] leading-[0.8]">LIFE IS ART<span className="text-signal">.</span></h1>
      <div className="mt-12 grid gap-12 border-t border-ink pt-10 md:grid-cols-2">
        <p className="font-display text-[clamp(28px,3.4vw,52px)] leading-[0.92]">STYLE IS NOT A UNIFORM.<br />IT IS A LANGUAGE.<br />SPEAK YOURS.</p>
        <div className="max-w-xl space-y-4 text-[14px] leading-relaxed">
          <p>We do not believe in perfect. We believe in real. In raw. In the way a worn-in jacket tells a story no new one can. Style is not something you buy — it is something you build, one decision at a time. This is the philosophy. This is The 87th Club.</p>
          <p>The 87th Club is not a members-only lounge. It is not built on status, exclusivity, or who you know. It is a shared cultural space — open to anyone who dresses with intention, moves through the world with curiosity, and believes that style is a form of expression. The Club is wherever you are.</p>
          <p>Not a trend. Not a moment. A movement rooted in African youth, creativity, and radical self-expression.</p>
        </div>
      </div>
      <section aria-labelledby="values-h" className="mt-20">
        <h2 id="values-h" className="label mb-4 text-mute">VALUES</h2>
        <ul className="grid border-t border-line md:grid-cols-4">
          {VALUES.map(([n, t, d]) => (
            <li key={n} className="border-b border-line py-6 md:border-r md:px-5 md:first:pl-0 md:last:border-r-0">
              <p className="font-display text-[44px] leading-none text-signal">{n}</p>
              <p className="font-display mt-3 text-[24px] leading-none">{t}</p>
              <p className="mt-2 text-mute">{d}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-20 bg-ink px-6 py-16 text-paper md:px-12">
        <p className="font-display text-[clamp(36px,5vw,80px)] leading-[0.88]">YOU ARE NOT A CUSTOMER.<br />YOU ARE A PARTICIPANT.</p>
        <p className="mt-6 max-w-xl text-paper/70">You shape the culture, you carry the energy, you make it real. Every photo, every fit, every moment shared is part of something bigger. Wear it. Own it. Live it.</p>
      </section>
    </article>
  );
}
