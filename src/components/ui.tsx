import type { CSSProperties, ReactNode } from "react";

export function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export const PANEL = "rounded-2xl border border-line bg-surface";
export const PAD = "px-5 py-8 sm:px-8 sm:py-9";

export const BUTTON_SOLID =
  "inline-flex items-center gap-1.5 rounded-xl border border-fg bg-fg px-4 py-2 text-sm font-medium text-bg transition-opacity hover:opacity-85";
export const BUTTON_OUTLINE =
  "inline-flex items-center gap-1.5 rounded-xl border border-line-strong px-4 py-2 text-sm font-medium transition-colors hover:bg-surface-2";

// Position in the page load sequence, see .enter in globals.css.
export const order = (i: number) => ({ "--i": i }) as CSSProperties;

export function Heading({ children }: { children: ReactNode }) {
  return <h2 className="text-xl font-medium tracking-[-0.025em]">{children}</h2>;
}

// Plain stand-in for projects without a screenshot.
export function ImagePlaceholder({ className }: { className?: string }) {
  return <div className={cx("bg-surface-2", className)} />;
}
