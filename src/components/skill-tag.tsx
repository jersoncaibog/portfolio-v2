"use client";

import { useRef } from "react";

const FRAME = 26; // px of the box's own side padding and border

// A skill's name. On hover, keyboard focus and tap the box opens to show its total across all projects.
export function SkillTag({ name, total, projects }: { name: string; total: string; projects: number }) {
  const line = useRef<HTMLSpanElement>(null);

  // How far left the open box has to move to stay inside the list.
  const place = (item: HTMLElement) => {
    if (!line.current || !item.parentElement) return;
    const { left, width } = item.getBoundingClientRect();
    const open = Math.max(width, line.current.scrollWidth + FRAME);
    item.style.setProperty("--shift", `${Math.min(0, item.parentElement.getBoundingClientRect().right - open - left)}px`);
  };

  return (
    <li
      className="group relative text-sm hover:z-10 focus-within:z-10"
      onPointerEnter={(e) => place(e.currentTarget)}
      onFocus={(e) => place(e.currentTarget)}
    >
      {/* Holds the closed size, so the open box covers its neighbours instead of pushing them. */}
      <span aria-hidden="true" className="invisible block border px-3 py-1.5">
        {name}
      </span>
      <span
        tabIndex={0}
        className="absolute top-0 left-0 block w-max min-w-full rounded-lg border border-line bg-surface px-3 py-1.5 text-muted shadow-black/8 transition-all duration-200 ease-out group-focus-within:left-(--shift) group-focus-within:border-line-strong group-focus-within:text-fg group-focus-within:shadow-lg group-hover:left-(--shift) group-hover:border-line-strong group-hover:text-fg group-hover:shadow-lg motion-safe:group-focus-within:-translate-y-1 motion-safe:group-hover:-translate-y-1 motion-reduce:transition-none dark:shadow-black/50"
      >
        {name}
        <span className="grid grid-cols-[0fr] grid-rows-[0fr] opacity-0 transition-all duration-200 ease-out group-focus-within:grid-cols-[1fr] group-focus-within:grid-rows-[1fr] group-focus-within:opacity-100 group-hover:grid-cols-[1fr] group-hover:grid-rows-[1fr] group-hover:opacity-100 motion-reduce:transition-none">
          <span ref={line} className="min-h-0 min-w-0 overflow-hidden text-xs whitespace-nowrap text-subtle">
            {total} in {projects} {projects === 1 ? "project" : "projects"}
          </span>
        </span>
      </span>
    </li>
  );
}
