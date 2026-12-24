import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { ConnectMenu } from "@/components/connect-menu";
import { ContributionGraph } from "@/components/contributions";
import { ArrowRightIcon, ArrowUpRightIcon } from "@/components/icons";
import { PageShell } from "@/components/page-shell";
import { Reveal } from "@/components/reveal";
import { SkillList } from "@/components/skill-list";
import { TechIcon, techColor } from "@/components/tech-icon";
import { TrackedLink } from "@/components/tracked-link";
import { Unfold, UnfoldList } from "@/components/unfold-list";
import { cx, Heading, ImagePlaceholder, order, PAD, PANEL } from "@/components/ui";
import { getContributions } from "@/lib/github";
import { featuredWork, formatRange, profile, timeline, work } from "@/lib/profile";

export default async function Home() {
  const { contact, links } = profile;
  const contributions = await getContributions(links.github);

  return (
    <PageShell>
      <section className={`${PANEL} ${PAD} enter`} style={order(1)}>
        <div className="flex items-end gap-3.5">
          <Image
            src={profile.photo}
            alt=""
            width={112}
            height={112}
            priority
            className="size-14 rounded-xl bg-surface-2 object-cover"
          />
          <div>
            <h1 className="leading-tight font-medium tracking-tight sm:text-lg sm:leading-tight">{profile.name}</h1>
            <p className="mt-1 text-sm leading-none text-subtle">{profile.location}</p>
          </div>
        </div>

        <p className="mt-8 text-[clamp(1.375rem,6.4vw,2.25rem)] leading-[1.15] font-medium tracking-[-0.035em]">
          Full-stack Engineer.
          <span className="block text-subtle">From Schema to Production.</span>
        </p>

        <div className="mt-7 flex">
          <ConnectMenu email={contact.email} github={links.github} linkedin={links.linkedin} resume={links.resume} />
        </div>
      </section>

      <Reveal>
        <section id="technologies" className={`${PANEL} ${PAD} enter scroll-mt-4`} style={order(2)}>
          <Heading>Technologies</Heading>
          <ul className="mt-6 grid grid-cols-6 gap-2 sm:grid-cols-9">
            {profile.featuredSkills.map((skill, i) => (
              // Hover is tracked here, not on the tile, so it doesn't flicker as the tile lifts off the cursor.
              <li key={skill} className="group">
                {/* Focusable so the name also shows on tap and with the keyboard. */}
                <span
                  role="img"
                  aria-label={skill}
                  tabIndex={0}
                  style={{ "--brand": techColor(skill), "--i": i } as CSSProperties}
                  className="wave relative flex aspect-square items-center justify-center rounded-lg border border-line bg-surface text-subtle transition duration-200 ease-out group-focus-within:z-10 group-focus-within:border-line-strong group-focus-within:text-(--brand) group-focus-within:shadow-lg group-hover:z-10 group-hover:border-line-strong group-hover:text-(--brand) group-hover:shadow-lg motion-safe:group-focus-within:-translate-y-1 motion-safe:group-hover:-translate-y-1 shadow-black/8 dark:shadow-black/50"
                >
                  <TechIcon name={skill} className="size-5 sm:size-6" />
                  <span
                    aria-hidden="true"
                    className={cx(
                      "pointer-events-none absolute bottom-full z-10 mb-2 rounded-xl border border-line bg-surface px-3.5 py-2 text-[13px] leading-none font-medium whitespace-nowrap text-fg opacity-0 shadow-lg shadow-black/5 transition duration-200 ease-out group-hover:opacity-100 group-focus-within:opacity-100 motion-safe:blur-sm motion-safe:group-hover:blur-none motion-safe:group-focus-within:blur-none motion-safe:translate-y-1 motion-safe:group-hover:translate-y-0 motion-safe:group-focus-within:translate-y-0 dark:shadow-black/40",
                      // The last of the 6 phone columns lines up right, to stay on screen.
                      i % 6 === 5 && "max-sm:right-0",
                    )}
                  >
                    {skill}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </Reveal>

      <Reveal>
        <section id="skills" className={`${PANEL} ${PAD} enter scroll-mt-4`} style={order(3)}>
          <Heading>Skills</Heading>
          <SkillList
            skills={profile.provenSkills.map(({ name, total, projects }) => ({ name, total, projects: projects.length }))}
          />
        </section>
      </Reveal>

      <Reveal>
        <section id="experience" className={`${PANEL} ${PAD} enter scroll-mt-4`} style={order(4)}>
          <Heading>Experience</Heading>
          <UnfoldList className="mt-6 flex flex-col gap-8">
            {timeline.map((item, i) => (
              <li key={`${item.title}-${item.start}`}>
                <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                  <div>
                    <h3 className="text-[15px] font-medium tracking-tight">{item.title}</h3>
                    <p className="text-sm text-subtle">{item.org}</p>
                  </div>
                  <p className="text-sm text-subtle tabular-nums">{formatRange(item.start, item.end)}</p>
                </div>
                <Unfold index={i}>
                  <ul className="mt-3 flex flex-col gap-1.5 rounded-xl border border-line bg-surface-2/40 px-4 py-3.5 text-[13px] leading-normal text-muted">
                    {item.lines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </Unfold>
              </li>
            ))}
          </UnfoldList>
        </section>
      </Reveal>

      <Reveal>
        <section id="projects" className={`${PANEL} ${PAD} enter scroll-mt-4`} style={order(5)}>
          <div className="flex items-center justify-between gap-4">
            <Heading>Projects</Heading>
            <Link href="/projects" className="group flex items-center gap-2.5 text-sm text-muted transition-colors hover:text-fg">
              View all {work.length} projects
              <span className="flex size-8 items-center justify-center rounded-full border border-line transition-colors group-hover:border-line-strong">
                <ArrowRightIcon size={14} />
              </span>
            </Link>
          </div>
          <ul className="mt-6 grid gap-x-4 gap-y-7 sm:grid-cols-2">
            {featuredWork.map((item) => {
              const cover = item.images[0];
              return (
                <li key={item.slug}>
                  <Link href={`/work/${item.slug}`} className="group block">
                    <div className="relative aspect-16/10 overflow-hidden rounded-lg border border-line bg-surface-2">
                      {cover ? (
                        <Image
                          src={cover.src}
                          alt={cover.alt}
                          fill
                          sizes="(min-width: 640px) 290px, 100vw"
                          className="object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.02]"
                        />
                      ) : (
                        <ImagePlaceholder className="size-full" />
                      )}
                    </div>
                    <h3 className="mt-3 text-[15px] font-medium tracking-tight">{item.name}</h3>
                    <p className="mt-0.5 text-[13px] text-subtle">{item.tagline}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </Reveal>

      {contributions && (
        <Reveal>
          <section id="github" className={`${PANEL} ${PAD} enter scroll-mt-4`} style={order(6)}>
            <div className="flex items-center justify-between gap-4">
              <Heading>GitHub activity</Heading>
              <TrackedLink
                event="contact_clicked"
                details={{ method: "GitHub", place: "activity" }}
                href={links.github}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center gap-2.5 text-sm text-muted transition-colors hover:text-fg"
              >
                View profile
                <span className="flex size-8 items-center justify-center rounded-full border border-line transition-colors group-hover:border-line-strong">
                  <ArrowUpRightIcon size={14} />
                </span>
              </TrackedLink>
            </div>
            <div className="mt-6">
              <ContributionGraph {...contributions} repositories={profile.githubRepositories} />
            </div>
          </section>
        </Reveal>
      )}

      <Reveal>
        <footer id="contact" className="enter flex scroll-mt-4 justify-center gap-8 px-5 pt-5 pb-7 text-sm text-muted" style={order(7)}>
          <TrackedLink event="contact_clicked" details={{ method: "Email", place: "footer" }} href={`mailto:${contact.email}`} className="transition-colors hover:text-fg">
            Email
          </TrackedLink>
          <TrackedLink event="contact_clicked" details={{ method: "GitHub", place: "footer" }} href={links.github} target="_blank" rel="noreferrer" className="transition-colors hover:text-fg">
            GitHub
          </TrackedLink>
          <TrackedLink event="contact_clicked" details={{ method: "LinkedIn", place: "footer" }} href={links.linkedin} target="_blank" rel="noreferrer" className="transition-colors hover:text-fg">
            LinkedIn
          </TrackedLink>
        </footer>
      </Reveal>
    </PageShell>
  );
}
