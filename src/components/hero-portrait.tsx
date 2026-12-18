"use client";

import Image from "next/image";
import { useState } from "react";

// If the optimized copy can't be decoded (a damaged cache entry on the server or in the browser),
// the original file is used, so the portrait never stays blank.
export function HeroPortrait({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <Image
      src={src}
      alt={alt}
      fill
      preload
      sizes="45vw"
      unoptimized={failed}
      onError={() => setFailed(true)}
      className="object-cover"
    />
  );
}
