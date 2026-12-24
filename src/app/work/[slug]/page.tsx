import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Gallery } from "@/components/gallery";
import { BackLink, NextProjectLink } from "@/components/case-nav";
import { ArrowRightIcon, ArrowUpRightIcon } from "@/components/icons";
import { PageShell } from "@/components/page-shell";
import { Reveal } from "@/components/reveal";
import { TrackedLink } from "@/components/tracked-link";
import { BUTTON_OUTLINE, BUTTON_SOLID, Heading, order, PAD, PANEL } from "@/components/ui";
import { getNextWork, getWork, profile, work } from "@/lib/profile";

const POINTS_HEADING = { own: "What I built", shared: "My contribution", unconfirmed: "About the project" };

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

  const { live, document, admin, source } = item.links;

  return (
    <PageShell>
      <section className={`${PANEL} ${PAD} enter`} style={order(1)}>
        <BackLink />
        <h1 className="mt-5 text-[clamp(1.375rem,6vw,1.875rem)] leading-[1.2] font-medium tracking-[-0.03em] text-balance">{item.title}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">{item.summary}</p>
        {(live || document || admin || source) && (
          <div className="mt-6 flex flex-wrap gap-2.5">
            {live && (
              <TrackedLink event="project_link_clicked" details={{ project: item.slug, link: "Live site" }} href={live} target="_blank" rel="noreferrer" className={BUTTON_SOLID}>
                Live site <ArrowUpRightIcon size={14} />
              </TrackedLink>
            )}
            {document && (
              <TrackedLink event="project_link_clicked" details={{ project: item.slug, link: document.label }} href={document.href} target="_blank" rel="noreferrer" className={BUTTON_SOLID}>
                {document.label} <ArrowUpRightIcon size={14} />
              </TrackedLink>
            )}
            {admin && (
              <TrackedLink event="project_link_clicked" details={{ project: item.slug, link: "Admin panel" }} href={admin} target="_blank" rel="noreferrer" className={BUTTON_OUTLINE}>
                Admin panel <ArrowUpRightIcon size={14} />
              </TrackedLink>
            )}
            {source && (
              <TrackedLink event="project_link_clicked" details={{ project: item.slug, link: "Source" }} href={source} target="_blank" rel="noreferrer" className={BUTTON_OUTLINE}>
                Source <ArrowUpRightIcon size={14} />
              </TrackedLink>
            )}
          </div>
        )}
      </section>

      {item.images.length > 0 && (
        <div className="enter" style={order(2)}>
          <Gallery images={item.images} />
        </div>
      )}

      <Reveal>
        <div className={`${PANEL} enter divide-y divide-line`} style={order(3)}>
          <dl className={`${PAD} grid grid-cols-[72px_minmax(0,1fr)] gap-y-3 text-sm sm:grid-cols-[120px_minmax(0,1fr)]`}>
            {item.role && <Detail label="Role">{item.role}</Detail>}
            {item.year && <Detail label="Year">{item.year}</Detail>}
            <Detail label="Stack">{item.stack.join(", ")}</Detail>
          </dl>

          {item.impact && (
            <section className={PAD}>
              <Heading>The result</Heading>
              <p className="mt-4 text-[15px] leading-relaxed text-muted">{item.impact}</p>
            </section>
          )}

          {item.stats.length > 0 && (
            <ul className={`${PAD} grid grid-cols-2 gap-x-6 gap-y-6 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none`}>
              {item.stats.map((stat) => (
                <li key={stat.label}>
                  <p className="text-xl font-medium tracking-[-0.025em]">{stat.value}</p>
                  <p className="mt-0.5 text-[13px] leading-snug text-subtle">{stat.label}</p>
                </li>
              ))}
            </ul>
          )}

          <Reveal>
            <section className={PAD}>
              <Heading>{POINTS_HEADING[item.contribution ?? "own"]}</Heading>
              <ul className="mt-6 flex flex-col gap-6">
                {item.points.map((point) => (
                  <li key={point.label}>
                    <h3 className="text-[15px] font-medium tracking-tight">{point.label}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{point.text}</p>
                  </li>
                ))}
              </ul>
            </section>
          </Reveal>
        </div>
      </Reveal>

      <Reveal>
        <NextProjectLink
          slug={next.slug}
          className={`${PANEL} enter group flex items-center justify-between gap-4 px-5 py-5 sm:px-8`}
          style={order(4)}
        >
          <span className="min-w-0">
            <span className="block text-[13px] text-subtle">Next project</span>
            <span className="mt-0.5 block text-[15px] font-medium tracking-tight">{next.name}</span>
          </span>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-line transition-colors group-hover:border-line-strong">
            <ArrowRightIcon size={14} />
          </span>
        </NextProjectLink>
      </Reveal>
    </PageShell>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-subtle">{label}</dt>
      <dd>{children}</dd>
    </>
  );
}
