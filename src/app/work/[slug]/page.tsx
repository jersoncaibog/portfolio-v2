import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Gallery } from "@/components/gallery";
import { BackLink, NextProjectLink } from "@/components/case-nav";
import { ArrowRightIcon, ArrowUpRightIcon, FileTextIcon } from "@/components/icons";
import { NavLinks } from "@/components/nav-links";
import { Band, ButtonLink, Chip, FooterLine, NavBar, SectionHeader } from "@/components/ui";
import { getNextWork, getWork, profile, work } from "@/lib/profile";

export const dynamicParams = false;

export function generateStaticParams() {
  return work.map((w) => ({ slug: w.slug }));
}

export async function generateMetadata(props: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const item = getWork(slug);
  if (!item) return {};
  return { title: `${item.title} — ${profile.name}`, description: item.summary };
}

export default async function CaseStudy(props: PageProps<"/work/[slug]">) {
  const { slug } = await props.params;
  const item = getWork(slug);
  if (!item) notFound();
  const next = getNextWork(slug);

  return (
    <>
      <NavBar>
        <BackLink />
        <nav className="flex items-center gap-4 max-[359px]:gap-3 max-[359px]:text-xs sm:gap-6">
          <NavLinks />
        </nav>
      </NavBar>
      <main>
        {/* Header */}
        <section>
          <div className="wrap pt-8 pb-10 sm:pt-14 sm:pb-14">
            <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
              <div className="flex min-w-0 flex-col gap-5">
                <h1 className="display max-w-[18ch] text-[clamp(2.5rem,7vw,6rem)] text-balance break-words">{item.title}</h1>
                <p className="max-w-[60ch] text-[15px] leading-relaxed text-muted sm:text-base">{item.summary}</p>
              </div>
              {(item.links.live || item.links.admin || item.links.source || item.links.document) && (
                <div className="flex shrink-0 flex-wrap gap-2.5">
                  {item.links.live && (
                    <ButtonLink primary href={item.links.live} target="_blank" rel="noreferrer">
                      Live site <ArrowUpRightIcon size={15} />
                    </ButtonLink>
                  )}
                  {item.links.document && (
                    <ButtonLink primary href={item.links.document.href} target="_blank" rel="noreferrer">
                      <FileTextIcon size={15} /> {item.links.document.label}
                    </ButtonLink>
                  )}
                  {item.links.admin && (
                    <ButtonLink href={item.links.admin} target="_blank" rel="noreferrer">
                      Admin panel <ArrowUpRightIcon size={15} />
                    </ButtonLink>
                  )}
                  {item.links.source && (
                    <ButtonLink href={item.links.source} target="_blank" rel="noreferrer">
                      Source <ArrowUpRightIcon size={15} />
                    </ButtonLink>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Images + details */}
        <Band className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <Gallery images={item.images} />
          <div className="flex flex-col divide-y divide-line-strong border-y border-line-strong lg:self-start">
            {item.role && <Detail label="Role">{item.role}</Detail>}
            {item.year && <Detail label="Year">{item.year}</Detail>}
            <div className="flex flex-col gap-3 py-5">
              <span className="label text-red-text">STACK</span>
              <ul className="reveal-group flex flex-wrap gap-2">
                {item.stack.map((tech) => (
                  <li key={tech}>
                    <Chip>{tech}</Chip>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Band>

        {/* Numbers */}
        {item.stats.length > 0 && (
          <Band>
            <ul className="reveal-group grid grid-cols-2 gap-x-6 gap-y-8 md:auto-cols-fr md:grid-flow-col md:grid-cols-none">
              {item.stats.map((stat) => (
                <li key={stat.label} className="flex flex-col gap-2 border-l border-red pl-5">
                  <span className="display text-[clamp(2.25rem,5vw,4rem)] text-red-text">{stat.value}</span>
                  <span className="label text-fg-2">{stat.label}</span>
                </li>
              ))}
            </ul>
          </Band>
        )}

        {/* What I built */}
        <Band className="flex flex-col gap-8">
          <SectionHeader>What I built</SectionHeader>
          <ul className="reveal-group grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(240px,1fr))]">
            {item.points.map((point) => (
              <li key={point.label} className="flex flex-col gap-2.5">
                <h3 className="text-sm font-semibold tracking-[0.04em] text-red-text uppercase">{point.label}</h3>
                <p className="text-sm leading-relaxed text-muted">{point.text}</p>
              </li>
            ))}
          </ul>
        </Band>

        {/* Next */}
        <NextProjectLink
          slug={next.slug}
          className="group block border-t border-line transition-colors hover:bg-row-hover focus-visible:-outline-offset-4"
        >
          <span className="wrap flex items-center justify-between gap-6 py-10 sm:py-14">
            <span className="flex min-w-0 flex-col gap-2">
              <span className="label text-red-text group-hover:text-fg">NEXT PROJECT</span>
              <span className="display text-[clamp(1.75rem,5vw,4rem)]">{next.name}</span>
            </span>
            <ArrowRightIcon
              size={36}
              className="shrink-0 text-red-text transition-transform group-hover:translate-x-1.5 group-hover:text-fg"
            />
          </span>
        </NextProjectLink>
      </main>

      <footer>
        <FooterLine />
      </footer>
    </>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 py-5">
      <span className="label text-red-text">{label}</span>
      <span className="text-[15px] font-medium">{children}</span>
    </div>
  );
}
