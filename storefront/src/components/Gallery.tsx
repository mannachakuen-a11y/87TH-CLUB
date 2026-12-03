"use client";
import Image from "next/image";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Img = { url: string; alt: string | null };

export function Gallery({ images, name }: { images: Img[]; name: string }) {
  const [i, setI] = useState(0);
  if (!images.length)
    return <div className="flex aspect-[4/5] items-center justify-center bg-paper"><span className="label text-mute">PRODUCT PHOTOGRAPHY PENDING</span></div>;
  const go = (d: number) => setI((x) => (x + d + images.length) % images.length);
  return (
    <div className="md:grid md:grid-cols-[72px_1fr] md:gap-4">
      <div className="relative order-2 aspect-[4/5] bg-white md:order-none md:col-start-2 md:aspect-auto md:h-[calc(100dvh-120px)] md:min-h-[520px]"
        tabIndex={0} role="region" aria-roledescription="carousel" aria-label={`${name} photographs`}
        onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}>
        <Image key={images[i].url} src={images[i].url} alt={images[i].alt ?? `${name} — image ${i + 1}`} fill priority sizes="(min-width:768px) 60vw, 100vw" className="object-contain" />
        {images.length > 1 && (
          <>
            <button onClick={() => go(-1)} aria-label="Previous image" className="absolute top-1/2 left-2 -translate-y-1/2 bg-white/80 p-2 hover:bg-white"><ChevronLeft size={18} /></button>
            <button onClick={() => go(1)} aria-label="Next image" className="absolute top-1/2 right-2 -translate-y-1/2 bg-white/80 p-2 hover:bg-white"><ChevronRight size={18} /></button>
            <p className="label absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] text-mute" aria-live="polite">{i + 1} / {images.length}</p>
          </>
        )}
      </div>
      {images.length > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto md:col-start-1 md:row-start-1 md:mt-0 md:flex-col md:overflow-visible" aria-label="Choose image">
          {images.map((im, n) => (
            <li key={im.url} className="shrink-0">
              <button onClick={() => setI(n)} aria-label={`Show image ${n + 1}`} aria-current={n === i}
                className={`relative block h-[88px] w-[70px] border bg-white ${n === i ? "border-ink" : "border-transparent hover:border-line"}`}>
                <Image src={im.url} alt="" fill sizes="72px" className="object-contain p-1" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
