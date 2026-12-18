"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { cx } from "./ui";

type Section = { id: string; label: string };

// Dot navigation on the right edge. Hidden below lg, where the gutter is too
// narrow for usable targets.
export function SectionDots({ sections }: { sections: Section[] }) {
  const [active, setActive] = useState(sections[0].id);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const tops = sections.flatMap(({ id }) => {
        const el = document.getElementById(id);
        return el ? [{ id, top: el.getBoundingClientRect().top }] : [];
      });
      const passed = tops.filter((s) => s.top <= window.innerHeight * 0.4);
      const last = passed.at(-1) ?? tops[0];
      if (!last) return;
      // Sections can sit side by side in one row: prefer the one that was
      // clicked, otherwise the first in the row.
      const row = tops.filter((s) => Math.abs(s.top - last.top) < 40);
      const clicked = row.find((s) => `#${s.id}` === window.location.hash);
      setActive((clicked ?? row[0]).id);
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [sections]);

  const go = (event: MouseEvent, id: string) => {
    const el = document.getElementById(id);
    if (!el || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    window.history.replaceState(null, "", `#${id}`);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "instant" : "smooth" });
    setActive(id);
  };

  return (
    <nav className="section-dots fixed top-1/2 z-30 hidden -translate-y-1/2 flex-col rounded-full border border-line py-1.5 lg:flex">
      {sections.map(({ id, label }) => (
        <a
          key={id}
          href={`#${id}`}
          aria-label={label}
          aria-current={active === id ? "true" : undefined}
          onClick={(event) => go(event, id)}
          className="group flex size-6 items-center justify-center"
        >
          <span
            className={cx(
              "size-1.5 rounded-full transition-[background-color,scale] duration-300 ease-(--ease-out)",
              active === id ? "scale-125 bg-fg-strong shadow-[0_0_0_3px_var(--bg),0_0_0_4px_var(--red)]" : "bg-dot group-hover:bg-red",
            )}
          />
        </a>
      ))}
    </nav>
  );
}
