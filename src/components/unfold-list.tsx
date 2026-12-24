"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// A list whose <Unfold> panels stay folded until the middle of its section reaches the middle of the
// screen, then open once.
export function UnfoldList({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLOListElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    // Counts only the top half of the screen, so half the section is in it at that point.
    const observer = new IntersectionObserver(
      (entries) => entries.some((e) => e.intersectionRatio >= 0.5) && setOpen(true),
      { rootMargin: "0px 0px -50% 0px", threshold: 0.5 },
    );
    observer.observe(el.closest("section") ?? el);
    return () => observer.disconnect();
  }, [open]);

  return (
    <ol ref={ref} data-open={open || undefined} className={`group/unfold ${className ?? ""}`}>
      {children}
    </ol>
  );
}

// A panel that opens like a dropdown. `index` makes each one start after the one above it.
export function Unfold({ index, children }: { index: number; children: ReactNode }) {
  return (
    <div
      style={{ transitionDelay: `${index * 600}ms` }}
      className="grid grid-rows-[0fr] opacity-0 blur-md transition-all duration-1100 ease-in-out group-data-open/unfold:grid-rows-[1fr] group-data-open/unfold:opacity-100 group-data-open/unfold:blur-none motion-reduce:transition-none noscript:grid-rows-[1fr] noscript:opacity-100 noscript:blur-none"
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}
