"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";

type Target = "work" | "contact";

// On the home page the links scroll to a section; elsewhere they open /projects and the home
// page's contact band.
export function NavLinks() {
  const pathname = usePathname();
  const home = pathname === "/";
  const [inView, setInView] = useState<Target | null>(null);

  useEffect(() => {
    if (!home || !("IntersectionObserver" in window)) return;
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) visible.add(target.id);
          else visible.delete(target.id);
        }
        // Nothing is active while the hero shows.
        setInView(visible.has("about") ? null : visible.has("contact") ? "contact" : visible.has("work") ? "work" : null);
      },
      // From just under the sticky nav to two thirds down, so a section has to really be in view.
      { rootMargin: "-80px 0px -33% 0px" },
    );
    for (const id of ["about", "work", "contact"]) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, [home]);

  const scrollTo = (event: MouseEvent, id: Target) => {
    const section = document.getElementById(id);
    if (!section || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    window.history.replaceState(null, "", `#${id}`);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    section.scrollIntoView({ behavior: reduce ? "instant" : "smooth" });
    // Keyboard users continue from the section, as with a plain anchor.
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  };

  const link = "nav-link flex h-11 items-center text-muted transition-colors hover:text-red-text";

  if (home) {
    return (
      <>
        <a href="#work" onClick={(event) => scrollTo(event, "work")} aria-current={inView === "work" || undefined} className={link}>
          Projects
        </a>
        <a
          href="#contact"
          onClick={(event) => scrollTo(event, "contact")}
          aria-current={inView === "contact" || undefined}
          className={link}
        >
          Contact
        </a>
      </>
    );
  }
  return (
    <>
      <Link href="/projects" aria-current={pathname === "/projects" ? "page" : undefined} className={link}>
        Projects
      </Link>
      <Link href="/#contact" className={link}>
        Contact
      </Link>
    </>
  );
}
