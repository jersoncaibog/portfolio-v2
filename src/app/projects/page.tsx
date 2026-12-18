import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon } from "@/components/icons";
import { NavLinks } from "@/components/nav-links";
import { ProjectList } from "@/components/project-list";
import { Band, FooterLine, NavBar } from "@/components/ui";
import { profile, work } from "@/lib/profile";

export const metadata: Metadata = {
  title: `Projects — ${profile.name}`,
  description: `All projects by ${profile.name}, ${profile.title}.`,
};

export default function Projects() {
  return (
    <>
      <NavBar>
        <Link href="/" className="label group inline-flex items-center gap-2 py-1 text-muted transition-colors hover:text-fg">
          <ArrowLeftIcon size={16} className="text-red-text transition-transform group-hover:-translate-x-1" />
          home
        </Link>
        <nav className="flex items-center gap-4 max-[359px]:gap-3 max-[359px]:text-xs sm:gap-6">
          <NavLinks />
        </nav>
      </NavBar>
      <main>
        <section>
          <div className="wrap pt-8 pb-10 sm:pt-14 sm:pb-14">
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
              <h1 className="display text-[clamp(3.5rem,13vw,10rem)]">All projects</h1>
              <span className="label pb-3 text-[12px] text-red-text">{work.length} projects</span>
            </div>
          </div>
        </section>

        <Band className="flex flex-col">
          <ProjectList items={work} />
        </Band>
      </main>

      <footer>
        <FooterLine />
      </footer>
    </>
  );
}
