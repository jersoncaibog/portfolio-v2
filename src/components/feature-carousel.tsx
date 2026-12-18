"use client";

import { useEffect, useRef, type ReactNode } from "react";

const SPEED = 35; // px per second
const RESUME_DELAY = 1500; // ms after the last touch, hover or focus

// On phones and tablets the items drift right to left in an endless loop, and hand control to
// the user while they touch, hover or focus it. The second copy only closes the loop: screen
// readers and the keyboard never reach it. From lg up, and with reduced motion, it is a plain row.
export function FeatureCarousel({ label, children }: { label: string; children: ReactNode }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const firstRef = useRef<HTMLUListElement>(null);
  const copyRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const first = firstRef.current;
    const copy = copyRef.current;
    if (!scroller || !first || !copy) return;

    copy.querySelectorAll("a").forEach((link) => link.setAttribute("tabindex", "-1"));

    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    // Without observer support, treat it as always on screen.
    const canObserve = "IntersectionObserver" in window;
    let onScreen = !canObserve;
    let held = 0; // touches, hover and focus currently holding it
    let resumeTimer: number | undefined;
    let frame: number | undefined;
    let last = 0;
    let pos = 0; // exact position; scrollLeft may round it
    let placed = false;

    // Width of one set plus the gap: shifting by it shows exactly the same picture.
    const loopWidth = () => (copy.offsetParent ? copy.offsetLeft - first.offsetLeft : 0);

    const wrap = () => {
      const width = loopWidth();
      if (!width) return;
      if (scroller.scrollLeft >= width) scroller.scrollLeft -= width;
      else if (scroller.scrollLeft < 1) scroller.scrollLeft += width;
    };

    const tick = (now: number) => {
      const width = loopWidth();
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      if (width) {
        pos += SPEED * dt;
        // Kept above 0, where the scroll handler would wrap it again.
        if (pos >= width + 1) pos -= width;
        scroller.scrollLeft = pos;
      }
      frame = requestAnimationFrame(tick);
    };

    const stop = () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = undefined;
    };

    // Runs only when nothing holds it and it can actually be seen.
    const sync = () => {
      const width = loopWidth();
      if (width && !placed) {
        // Start with the first card where the page content starts, as on desktop.
        scroller.scrollLeft = width - parseFloat(getComputedStyle(first).getPropertyValue("--edge") || "0");
        placed = true;
      }
      const run = width > 0 && motion.matches && onScreen && !document.hidden && held === 0 && resumeTimer === undefined;
      if (run && frame === undefined) {
        pos = scroller.scrollLeft;
        last = performance.now();
        frame = requestAnimationFrame(tick);
      } else if (!run) stop();
    };

    const hold = () => {
      held++;
      window.clearTimeout(resumeTimer);
      resumeTimer = undefined;
      sync();
    };

    const scheduleResume = () => {
      window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(() => {
        resumeTimer = undefined;
        sync();
      }, RESUME_DELAY);
      sync();
    };

    const release = () => {
      held = Math.max(0, held - 1);
      if (held === 0) scheduleResume();
    };

    // Momentum after a swipe keeps scrolling with no finger down: wait until it settles.
    const onScroll = () => {
      wrap();
      if (frame === undefined && held === 0 && resumeTimer !== undefined) scheduleResume();
    };

    let touching = false;
    const onPointerDown = () => {
      if (touching) return;
      touching = true;
      hold();
    };
    const onPointerUp = () => {
      if (!touching) return;
      touching = false;
      release();
    };
    let hovering = false;
    const onPointerEnter = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || hovering) return;
      hovering = true;
      hold();
    };
    const onPointerLeave = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !hovering) return;
      hovering = false;
      release();
    };
    let focused = false;
    const onFocusIn = () => {
      if (focused) return;
      focused = true;
      hold();
    };
    const onFocusOut = (event: FocusEvent) => {
      if (!focused || scroller.contains(event.relatedTarget as Node | null)) return;
      focused = false;
      release();
    };

    const observer = canObserve
      ? new IntersectionObserver(([entry]) => {
          onScreen = entry.isIntersecting;
          sync();
        })
      : null;
    observer?.observe(scroller);
    sync();

    const resize = () => {
      if (!loopWidth()) {
        placed = false;
        scroller.scrollLeft = 0;
      }
      sync();
    };

    scroller.addEventListener("scroll", onScroll, { passive: true });
    scroller.addEventListener("pointerdown", onPointerDown);
    scroller.addEventListener("touchstart", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("touchend", onPointerUp);
    window.addEventListener("touchcancel", onPointerUp);
    scroller.addEventListener("pointerenter", onPointerEnter);
    scroller.addEventListener("pointerleave", onPointerLeave);
    scroller.addEventListener("focusin", onFocusIn);
    scroller.addEventListener("focusout", onFocusOut);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", resize);
    window.addEventListener("resize", resize);
    return () => {
      stop();
      window.clearTimeout(resumeTimer);
      observer?.disconnect();
      scroller.removeEventListener("scroll", onScroll);
      scroller.removeEventListener("pointerdown", onPointerDown);
      scroller.removeEventListener("touchstart", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("touchend", onPointerUp);
      window.removeEventListener("touchcancel", onPointerUp);
      scroller.removeEventListener("pointerenter", onPointerEnter);
      scroller.removeEventListener("pointerleave", onPointerLeave);
      scroller.removeEventListener("focusin", onFocusIn);
      scroller.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", resize);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const list = "flex w-max min-w-full shrink-0 justify-between gap-3";
  return (
    // A flex scroller, so its end padding stays inside the scroll range, as before.
    <div ref={scrollerRef} className="feature-marquee wrap flex gap-3 overflow-x-auto py-4 [scrollbar-width:none]">
      <ul ref={firstRef} aria-label={label} className={list}>
        {children}
      </ul>
      <ul ref={copyRef} aria-hidden="true" inert className={`feature-marquee-copy ${list}`}>
        {children}
      </ul>
    </div>
  );
}
