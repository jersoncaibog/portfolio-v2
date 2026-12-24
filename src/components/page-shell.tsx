import type { ReactNode } from "react";
import { ThemeToggle } from "./theme-toggle";
import { order } from "./ui";

// The narrow column shared by every page. The theme button sits in the corner of the first card.
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <main className="relative mx-auto flex w-full max-w-[684px] flex-col gap-3 p-3 sm:gap-4 sm:pt-5">
      <div className="enter absolute top-6 right-6 z-10 sm:top-11 sm:right-9" style={order(1)}>
        <ThemeToggle />
      </div>
      {children}
    </main>
  );
}
