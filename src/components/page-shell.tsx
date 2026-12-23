import Link from "next/link";
import type { ReactNode } from "react";
import { ThemeToggle } from "./theme-toggle";
import { PANEL } from "./ui";

const NAV = ["Projects", "Experience", "Skills", "Contact"];

// The narrow column and nav shared by every page. The links go to the homepage's sections.
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-[684px] flex-col gap-3 p-3 sm:gap-4 sm:pt-5">
      <header className={`${PANEL} enter flex items-center justify-between py-1.5 pr-3 pl-5 sm:pr-6 sm:pl-8`}>
        <nav className="flex gap-3.5 text-[13px] text-muted sm:gap-5 sm:text-sm">
          {NAV.map((name) => (
            <Link key={name} href={`/#${name.toLowerCase()}`} className="py-2 transition-colors hover:text-fg">
              {name}
            </Link>
          ))}
        </nav>
        <ThemeToggle />
      </header>
      <main className="flex flex-col gap-3 sm:gap-4">{children}</main>
    </div>
  );
}
