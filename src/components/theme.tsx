"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { useSyncExternalStore, type ReactNode } from "react";
import { cx } from "./ui";

// Match --bg in globals.css.
const THEME_COLOR = { dark: "#0a0a0a", light: "#f6f5f2" };

const subscribe = () => () => {};

// The server can't know the stored theme, so it and the first client render use "dark".
function useCurrentTheme() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const theme: "dark" | "light" = mounted && resolvedTheme === "light" ? "light" : "dark";
  return { theme, mounted, setTheme };
}

// Puts .dark or .light on <html> before first paint and stores the choice in localStorage.
// Dark is the default; a stored value of "system" follows the OS setting.
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="dark" enableSystem>
      <ThemeColor />
      {children}
    </NextThemesProvider>
  );
}

// React moves this into <head>. It lives here, not in the viewport export, so it can follow the toggle.
function ThemeColor() {
  const { theme } = useCurrentTheme();
  return <meta name="theme-color" content={THEME_COLOR[theme]} />;
}

export function ThemeToggle() {
  const { theme, mounted, setTheme } = useCurrentTheme();
  const icon = "absolute transition-[opacity,rotate,scale] duration-300 ease-(--ease-out)";
  const shown = "rotate-0 scale-100 opacity-100";

  return (
    <button
      type="button"
      aria-label="Toggle theme"
      onClick={() => {
        // Lets the main surfaces cross-fade to the new colors (see .theme-switching).
        const root = document.documentElement;
        root.classList.add("theme-switching");
        window.setTimeout(() => root.classList.remove("theme-switching"), 400);
        setTheme(theme === "dark" ? "light" : "dark");
      }}
      className="relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line text-muted transition-colors hover:text-red-text"
    >
      {mounted && (
        <>
          <SunIcon size={16} className={cx(icon, theme === "dark" ? shown : "-rotate-90 scale-50 opacity-0")} />
          <MoonIcon size={16} className={cx(icon, theme === "light" ? shown : "rotate-90 scale-50 opacity-0")} />
        </>
      )}
    </button>
  );
}
