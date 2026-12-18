"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const REVEALS = ".reveal, .reveal-group";

// Runs the scroll reveals, pauses looping animations off screen, and on desktop eases the
// backdrop blobs and the laptop toward the cursor. Without it every element simply shows.
export function Motion() {
  const pathname = usePathname();

  // Each page brings its own elements, so this runs again after every navigation.
  useEffect(() => {
    const loops = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) target.toggleAttribute("data-offscreen", !isIntersecting);
    });
    document.querySelectorAll(".loop").forEach((el) => loops.observe(el));

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => loops.disconnect();

    const reveals = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          // 15% in view, or a quarter of the screen for elements too tall to ever reach 15%.
          const enough = entry.intersectionRatio >= 0.15 || entry.intersectionRect.height >= window.innerHeight * 0.25;
          if (!entry.isIntersecting || !enough) continue;
          (entry.target as HTMLElement).dataset.reveal = "in";
          reveals.unobserve(entry.target);
        }
      },
      { threshold: [0, 0.05, 0.1, 0.15] },
    );

    const prepare = (el: HTMLElement) => {
      if (el.dataset.reveal) return;
      if (el.classList.contains("reveal-group")) {
        [...el.children].forEach((child, i) => (child as HTMLElement).style.setProperty("--i", String(i)));
      }
      // Only what is still below the screen waits for a reveal; anything already seen stays put.
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      el.dataset.reveal = "pending";
      reveals.observe(el);
    };
    document.querySelectorAll<HTMLElement>(REVEALS).forEach(prepare);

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

    return () => {
      loops.disconnect();
      reveals.disconnect();
      added.disconnect();
    };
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
