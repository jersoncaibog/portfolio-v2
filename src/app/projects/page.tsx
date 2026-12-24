import type { Metadata } from "next";
import Link from "next/link";
import { BackToTop } from "@/components/back-to-top";
import { ArrowLeftIcon } from "@/components/icons";
import { PageShell } from "@/components/page-shell";
import { ProjectList } from "@/components/project-list";
import { order, PAD, PANEL } from "@/components/ui";
import { profile, work } from "@/lib/profile";

export const metadata: Metadata = {
  title: `Projects — ${profile.name}`,
  description: `All projects by ${profile.name}, ${profile.title}.`,
};

export default function Projects() {
  return (
    <PageShell>
      <section className={`${PANEL} ${PAD} enter`} style={order(1)}>
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-subtle transition-colors hover:text-fg">
          <ArrowLeftIcon size={14} />
          Home
        </Link>
        <h1 className="mt-5 mb-7 text-[clamp(1.375rem,6.4vw,2.25rem)] leading-[1.15] font-medium tracking-[-0.035em]">All projects</h1>
        <ProjectList items={work} />
      </section>
      <BackToTop />
    </PageShell>
  );
}
