"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect } from "react";

const REVEALS = ".reveal, .reveal-group";

// Runs the scroll reveals, pauses looping animations off screen, and on desktop eases the
// backdrop blobs and the laptop toward the cursor. Without it every element simply shows.
export function Motion() {
  const pathname = usePathname();

  // Scroll reveals. Each page brings its own elements, so this runs again after every navigation,
  // and Fast Refresh or Strict Mode may tear it down and run it again at any time. Its cleanup
  // therefore puts everything back to visible, and the next run starts from scratch.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const timers = new Map<Element, number>();
    const pending = () => document.querySelectorAll<HTMLElement>('[data-reveal="pending"]');

    const show = (el: HTMLElement) => {
      window.clearTimeout(timers.get(el));
      timers.delete(el);
      el.dataset.reveal = "in";
      observer?.unobserve(el);
    };

    // No motion wanted or no observer: nothing is ever hidden.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const observer =
      reduce || !("IntersectionObserver" in window)
        ? null
        : new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                const el = entry.target as HTMLElement;
                if (!entry.isIntersecting) continue;
                // 15% in view, or a quarter of the screen for elements too tall to reach 15%.
                if (entry.intersectionRatio >= 0.15 || entry.intersectionRect.height >= window.innerHeight * 0.25) show(el);
                // Safety net: anything that entered the screen shows within 1.5s regardless.
                else if (!timers.has(el)) timers.set(el, window.setTimeout(() => show(el), 1500));
              }
            },
            { threshold: [0, 0.05, 0.1, 0.15] },
          );
    if (!observer) return;

    const prepare = (el: HTMLElement) => {
      if (el.dataset.reveal === "in") return;
      if (el.classList.contains("reveal-group")) {
        [...el.children].forEach((child, i) => (child as HTMLElement).style.setProperty("--i", String(i)));
      }
      // Only what is still below the screen waits for a reveal; anything already seen stays put.
      if (el.getBoundingClientRect().top < window.innerHeight) {
        delete el.dataset.reveal;
        return;
      }
      el.dataset.reveal = "pending";
      observer.observe(el);
    };
    document.querySelectorAll<HTMLElement>(REVEALS).forEach(prepare);
    // The hidden state applies only from here on, with the observer attached.
    root.classList.add("js-reveal");

    // Lists that render after the page (the sorted project list) get the same treatment.
    const added = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return;
          if (node.matches(REVEALS)) prepare(node);
          node.querySelectorAll<HTMLElement>(REVEALS).forEach(prepare);
        });
      }
    });
    added.observe(document.body, { childList: true, subtree: true });

    // Fallback sweep, independent of the observer: anything scrolled past (a jump to the bottom or
    // a side-dot click) shows at once, and anything on screen shows within 1.5s.
    let frame = 0;
    const sweep = (now = false) => {
      frame = 0;
      for (const el of pending()) {
        const box = el.getBoundingClientRect();
        if (box.bottom <= 0 || (now && box.top < window.innerHeight)) show(el);
        else if (box.top < window.innerHeight && !timers.has(el)) timers.set(el, window.setTimeout(() => show(el), 1500));
      }
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(() => sweep());
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    // Three seconds after the page has loaded, nothing on or above the screen may still be hidden.
    let loadTimer = 0;
    const afterLoad = () => (loadTimer = window.setTimeout(() => sweep(true), 3000));
    if (document.readyState === "complete") afterLoad();
    else window.addEventListener("load", afterLoad, { once: true });

    return () => {
      observer.disconnect();
      added.disconnect();
      cancelAnimationFrame(frame);
      window.clearTimeout(loadTimer);
      timers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("load", afterLoad);
      root.classList.remove("js-reveal");
      pending().forEach((el) => delete el.dataset.reveal);
    };
  }, [pathname]);

  // Looping animations pause while off screen.
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const loops = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) target.toggleAttribute("data-offscreen", !isIntersecting);
    });
    document.querySelectorAll(".loop").forEach((el) => loops.observe(el));
    return () => loops.disconnect();
  }, [pathname]);

  // Desktop only: blobs drift a few px with the cursor, and the laptop tilts toward it.
  useEffect(() => {
    const query = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (min-width: 64rem) and (prefers-reduced-motion: no-preference)",
    );
    const backdrop = document.querySelector<HTMLElement>(".backdrop");
    const now = { x: 0, y: 0, tiltX: 0, tiltY: 0 };
    const target = { ...now };
    let laptop: HTMLElement | null = null;
    let frame = 0;

    const tick = () => {
      frame = 0;
      let moving = false;
      for (const key of Object.keys(now) as (keyof typeof now)[]) {
        now[key] += (target[key] - now[key]) * 0.08;
        if (Math.abs(target[key] - now[key]) > 0.002) moving = true;
      }
      backdrop?.style.setProperty("--mx", now.x.toFixed(3));
      backdrop?.style.setProperty("--my", now.y.toFixed(3));
      laptop?.style.setProperty("--tilt-x", `${now.tiltX.toFixed(2)}deg`);
      laptop?.style.setProperty("--tilt-y", `${now.tiltY.toFixed(2)}deg`);
      if (moving) frame = requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      if (!query.matches || event.pointerType !== "mouse") return;
      target.x = (event.clientX / window.innerWidth) * 2 - 1;
      target.y = (event.clientY / window.innerHeight) * 2 - 1;
      // The laptop only follows while it is on screen.
      laptop = document.querySelector<HTMLElement>(".laptop");
      const box = laptop?.getBoundingClientRect();
      if (box && box.bottom > 0 && box.top < window.innerHeight) {
        const clamp = (v: number) => Math.max(-1, Math.min(1, v));
        target.tiltY = clamp((event.clientX - (box.left + box.width / 2)) / box.width) * 4;
        target.tiltX = clamp((box.top + box.height / 2 - event.clientY) / box.height) * 4;
      } else {
        target.tiltX = target.tiltY = 0;
      }
      frame ||= requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Scroll progress for browsers without scroll-driven animations.
  useEffect(() => {
    if (CSS.supports("animation-timeline: scroll()")) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const bar = document.querySelector<HTMLElement>(".scroll-progress");
      if (bar) bar.style.scale = `${max > 0 ? Math.min(1, window.scrollY / max) : 0} 1`;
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
  }, [pathname]);

  return null;
}
