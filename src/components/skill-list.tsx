"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { cx } from "@/components/ui";
import { watchFullView } from "@/lib/in-full-view";

type Skill = { name: string; total: string; projects: number };

const SHOW_TIME = 3500; // ms each skill stays open when they open by themselves
const FIRST_WAIT = 800; // ms before the first one opens
const GAP = 8; // px between boxes
const FRAME = 27; // px of a box's side padding and border, rounded up

// Splits the skills into rows that keep room for their widest open box, so opening one pushes its
// neighbours aside but never onto another row.
function fitRows(list: HTMLElement) {
  const rows: number[][] = [];
  let closed = 0;
  let extra = 0;
  list.querySelectorAll<HTMLElement>("[data-skill]").forEach((box, i) => {
    const [name, line] = [...box.querySelectorAll<HTMLElement>("[data-text]")].map((el) => el.scrollWidth + FRAME);
    const more = Math.max(0, line - name);
    if (rows.length && closed + GAP + name + Math.max(extra, more) <= list.clientWidth) {
      rows[rows.length - 1].push(i);
      closed += GAP + name;
      extra = Math.max(extra, more);
    } else {
      rows.push([i]);
      closed = name;
      extra = more;
    }
  });
  return rows;
}

// Skills open to show their total across all projects: on hover, keyboard focus and tap, and one by
// by themselves while the whole section is on screen and nobody is pointing at them.
export function SkillList({ skills }: { skills: Skill[] }) {
  const list = useRef<HTMLDivElement>(null);
  const mouse = useRef("");
  const [rows, setRows] = useState<number[][] | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [held, setHeld] = useState(false);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const fit = () => {
      const next = fitRows(el);
      setRows((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next));
    };
    const size = new ResizeObserver(fit);
    size.observe(el);
    document.fonts.ready.then(fit);
    const unwatch = watchFullView(el.closest("section") ?? el, setInView);
    return () => {
      size.disconnect();
      unwatch();
    };
  }, []);

  useEffect(() => {
    if (held || !inView || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const next = open === null ? 0 : (open + 1) % skills.length;
    const timer = setTimeout(() => setOpen(next), open === null ? FIRST_WAIT : SHOW_TIME);
    return () => clearTimeout(timer);
  }, [held, inView, open, skills.length]);

  const hold = (i: number) => {
    setOpen(i);
    setHeld(true);
  };

  // Browsers also report a move when a box slides under a still cursor. Those don't count, or the
  // boxes would keep opening each other.
  const point = (e: PointerEvent, i: number) => {
    const at = `${e.clientX},${e.clientY}`;
    if (e.pointerType !== "mouse" || at === mouse.current) return;
    mouse.current = at;
    hold(i);
  };

  const release = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    // A clicked box keeps the focus, which would keep it open.
    if (list.current?.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    setHeld(false);
  };

  return (
    // One open box makes its row a line taller. Without one that line is kept free at the bottom, so
    // the sections below stay in place.
    <div
      ref={list}
      role="list"
      onPointerLeave={release}
      className={cx(
        "mt-6 flex flex-col gap-2 transition-[padding] duration-300 ease-out motion-reduce:transition-none",
        open === null && "pb-4",
      )}
    >
      {(rows ?? [skills.map((_, i) => i)]).map((row) => (
        <div
          key={row[0]}
          role="presentation"
          className={cx(
            "flex items-start gap-2 transition-[height] duration-300 ease-out motion-reduce:transition-none",
            !rows ? "flex-wrap" : open !== null && row.includes(open) ? "h-12.5" : "h-8.5",
          )}
        >
          {row.map((i) => {
            const { name, total, projects } = skills[i];
            const isOpen = i === open;
            return (
              <div
                key={name}
                role="listitem"
                data-skill
                data-open={isOpen || undefined}
                onPointerMove={(e) => point(e, i)}
                className="shrink-0 text-sm"
              >
                <div
                  tabIndex={0}
                  onFocus={() => hold(i)}
                  onBlur={() => setHeld(false)}
                  className={cx(
                    "w-max rounded-lg border border-line bg-surface px-3 py-1.5 transition-colors duration-300 ease-out motion-reduce:transition-none",
                    isOpen ? "text-fg" : "text-muted",
                  )}
                >
                  <span data-text className="block w-max">
                    {name}
                  </span>
                  <span
                    className={cx(
                      "grid transition-all duration-300 ease-out motion-reduce:transition-none",
                      isOpen ? "grid-cols-[1fr] grid-rows-[1fr] opacity-100" : "grid-cols-[0fr] grid-rows-[0fr] opacity-0 motion-safe:blur-sm",
                    )}
                  >
                    <span data-text className="min-h-0 min-w-0 overflow-hidden text-xs whitespace-nowrap text-subtle">
                      {total} in {projects} {projects === 1 ? "project" : "projects"}
                    </span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
