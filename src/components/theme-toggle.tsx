"use client";

import { useRef } from "react";
import { MoonIcon, SunIcon } from "./icons";

// The saved theme is applied before first paint by the inline script in layout.tsx.
export function ThemeToggle() {
  const timer = useRef<number>(undefined);

  const toggle = () => {
    const root = document.documentElement;
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = theme;

    // The colours fade in globals.css. Until they finish, elements skip their own hover
    // transitions, which would otherwise trail behind the rest of the page.
    root.dataset.themeFade = "";
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => delete root.dataset.themeFade, 450);

    try {
      localStorage.setItem("theme", theme);
    } catch {}
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Switch between light and dark"
      className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-fg"
    >
      <MoonIcon size={18} className="dark:hidden" />
      <SunIcon size={18} className="hidden dark:block" />
    </button>
  );
}
