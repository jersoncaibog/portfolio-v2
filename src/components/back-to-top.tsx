"use client";

import { useEffect, useState } from "react";
import { ArrowUpIcon } from "./icons";
import { cx } from "./ui";

const SHOW_AFTER = 400; // px scrolled

// Round button at the bottom middle, shown once the page is scrolled. The smooth scroll comes from globals.css.
export function BackToTop() {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const update = () => setShown(window.scrollY > SHOW_AFTER);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    // Higher on phones, to stay clear of the "Talk to Atlas" button.
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-30 flex justify-center sm:bottom-8">
      <button
        type="button"
        aria-label="Back to top"
        onClick={() => window.scrollTo({ top: 0 })}
        className={cx(
          "flex size-10 cursor-pointer items-center justify-center rounded-full border border-line bg-surface text-muted shadow-lg shadow-black/8 transition-all duration-300 ease-out hover:border-line-strong hover:text-fg motion-reduce:transition-none dark:shadow-black/50",
          shown ? "pointer-events-auto" : "invisible opacity-0 motion-safe:blur-sm motion-safe:translate-y-2",
        )}
      >
        <ArrowUpIcon size={16} />
      </button>
    </div>
  );
}
