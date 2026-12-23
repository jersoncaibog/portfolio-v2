"use client";

import Image from "next/image";
import { useState } from "react";
import type { WorkImage } from "@/lib/profile";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons";
import { cx, PANEL } from "./ui";

// Expects at least one image.
export function Gallery({ images }: { images: WorkImage[] }) {
  const [index, setIndex] = useState(0);

  const go = (n: number) => setIndex((n + images.length) % images.length);
  const current = images[index];
  const many = images.length > 1;

  return (
    <div className={cx(PANEL, "flex flex-col gap-2.5 p-2.5")}>
      <div className="relative aspect-16/10 overflow-hidden rounded-lg border border-line bg-surface-2">
        <Image
          src={current.src}
          alt={current.alt}
          fill
          sizes="(min-width: 684px) 640px, 100vw"
          className="object-cover"
          priority={index === 0}
        />
        {many && (
          <>
            <span className="absolute top-3 right-3 rounded-full border border-line bg-surface/90 px-2.5 py-0.5 text-xs text-muted">
              {index + 1} / {images.length}
            </span>
            <button
              type="button"
              aria-label="Previous image"
              onClick={() => go(index - 1)}
              className="absolute top-1/2 left-3 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface/90 text-fg transition-colors hover:bg-surface"
            >
              <ChevronLeftIcon size={16} />
            </button>
            <button
              type="button"
              aria-label="Next image"
              onClick={() => go(index + 1)}
              className="absolute top-1/2 right-3 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface/90 text-fg transition-colors hover:bg-surface"
            >
              <ChevronRightIcon size={16} />
            </button>
          </>
        )}
      </div>

      {many && (
        <div className="grid grid-cols-5 gap-2">
          {images.map((image, i) => (
            <button
              key={image.src}
              type="button"
              aria-label={`Show image ${i + 1}${image.caption ? `: ${image.caption}` : ""}`}
              aria-current={i === index}
              onClick={() => go(i)}
              className={cx(
                "relative aspect-16/10 overflow-hidden rounded-md bg-surface-2 transition-opacity",
                i === index ? "border-2 border-fg" : "border border-line opacity-70 hover:opacity-100",
              )}
            >
              <Image src={image.src} alt="" fill sizes="160px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      {current.caption && <p className="px-1 pb-1 text-[13px] text-subtle">{current.caption}</p>}
    </div>
  );
}
