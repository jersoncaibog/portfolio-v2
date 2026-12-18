import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  BriefcaseIcon,
  GraduationCapIcon,
  ImagesIcon,
} from "@/components/icons";
import { ContactBand } from "@/components/contact-band";
import { ContributionGraph } from "@/components/contributions";
import { Hero, TopNav } from "@/components/hero";
import { SectionDots } from "@/components/section-dots";
import { TechIcon } from "@/components/tech-icon";
import { Band, Chip, cx, FooterLine, ImagePlaceholder, MetaBadges, SectionHeader } from "@/components/ui";
import { getContributions } from "@/lib/github";
import { featuredWork, formatDuration, formatRange, profile, timeline } from "@/lib/profile";

// Re-render daily so "Now" durations stay current.
export const revalidate = 86400;

const sections = [
  { id: "about", label: "About" },
  { id: "work", label: "Selected work" },
  { id: "skills", label: "Skills" },
  { id: "experience", label: "Experience & education" },
  { id: "github", label: "Github" },
];

const external = { target: "_blank", rel: "noreferrer" };

export default async function Home() {
  const { contact, links } = profile;
  const githubLogin = new URL(links.github).pathname.split("/").filter(Boolean)[0];
  const contributions = await getContributions(githubLogin);
  const phoneHref = `tel:${contact.phone.replace(/\s/g, "")}`;
  const location = profile.location.replace(", Metro Manila", "");
  const education = profile.education[0];

  return (
    <>
      <TopNav />
      <SectionDots sections={contributions ? sections : sections.filter((s) => s.id !== "github")} />
      <main>
        <Hero
          githubLogin={githubLogin}
          phoneHref={phoneHref}
          location={location}
          contributions={contributions?.total ?? null}
        />

        {/* Work */}
        <Band id="work" className="flex flex-col gap-8 sm:gap-10">
          <SectionHeader
            index="02"
            action={
              <Link href="/projects" className="label group inline-flex items-center gap-2 py-2 text-fg transition-colors hover:text-red-text">
                All projects
                <ArrowRightIcon size={16} className="text-red-text transition-[translate] duration-300 ease-(--ease-out) group-hover:translate-x-[3px]" />
              </Link>
            }
          >
            Selected work
          </SectionHeader>
          <ul className="reveal-group grid gap-4 sm:grid-cols-2 lg:gap-5 lg:grid-cols-3">
            {featuredWork.map((item, i) => {
              const cover = item.images[0];
              return (
                <li key={item.slug}>
                  <Link href={`/work/${item.slug}`} className="card group flex h-full flex-col gap-4 rounded-2xl border border-line bg-card p-3 pb-4">
                    <div className="relative aspect-16/10 overflow-hidden rounded-[10px] border border-line-strong bg-surface transition-colors duration-300 ease-(--ease-out) group-hover:border-red">
                      {cover ? (
                        <Image
                          src={cover.src}
                          alt={cover.alt}
                          fill
                          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                          className="object-cover transition-transform duration-500 ease-(--ease-out) motion-safe:group-hover:scale-[1.04]"
                        />
                      ) : (
                        <ImagePlaceholder label="screenshot" className="size-full" />
                      )}
                      {item.images.length > 1 && (
                        <span className="label absolute right-2.5 bottom-2.5 flex items-center gap-1.5 rounded-[3px] border border-line-strong bg-overlay px-2 py-1 text-fg-2">
                          <ImagesIcon size={12} />
                          {item.images.length}
                        </span>
                      )}
                    </div>
                    <div className="flex items-start gap-4 px-1.5">
                      <span className="display text-[26px] text-red-text">{String(i + 1).padStart(2, "0")}</span>
                      <div className="flex min-w-0 flex-1 flex-col gap-2 pt-1">
                        <h3 className="text-[15px] leading-snug font-semibold text-fg">{item.name}</h3>
                        <p className="label text-muted">{item.cardStack.join(" · ")}</p>
                        <MetaBadges year={item.year} org={item.org} />
                      </div>
                      <ArrowUpRightIcon
                        size={20}
                        className="mt-1 shrink-0 text-muted transition-[color,translate] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-red-text"
                      />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Band>

        {/* Skills, experience, GitHub */}
        <div className="border-t border-line">
          <div
            className={cx(
              "wrap grid gap-12 py-12 sm:py-16 lg:grid-cols-[4fr_5fr] lg:gap-x-0",
              contributions && "xl:grid-cols-[4fr_5fr_5fr]",
            )}
          >
            <section id="skills" className="flex flex-col gap-7 lg:pr-10">
              <SectionHeader index="03">Skills</SectionHeader>
              <ul className="reveal-group flex flex-wrap gap-2">
                {profile.featuredSkills.map((skill) => (
                  <li key={skill}>
                    <Chip icon={<TechIcon name={skill} className="shrink-0 text-red-text" />}>{skill}</Chip>
                  </li>
                ))}
              </ul>
              {/* One sentence laid out as a row; its separators are kept for screen readers. */}
              <p className="reveal flex items-start justify-between gap-6 border-t border-line-strong pt-5">
                <span className="flex flex-col gap-1">
                  <span className="text-sm font-semibold">BS Information Technology, Cum Laude</span>
                  <span className="sr-only"> · </span>
                  <span className="text-[13px] text-muted">Eastern Samar State University</span>
                </span>
                <span className="sr-only">, </span>
                <span className="display text-[22px] text-red-text">{education.end}</span>
              </p>
            </section>

            <section id="experience" className="flex flex-col gap-7 lg:border-l lg:border-line lg:pl-10 xl:pr-10">
              <SectionHeader index="04">Experience &amp; education</SectionHeader>
              <ol className="reveal-group timeline flex flex-col">
                {timeline.map((item, i) => {
                  const Icon = i < profile.experience.length ? BriefcaseIcon : GraduationCapIcon;
                  return (
                    <li key={`${item.title}-${item.start}`} className="group relative flex gap-5 pb-4 last:pb-0">
                      <span
                        aria-hidden="true"
                        className="timeline-line absolute top-11 bottom-0 left-[21.5px] w-px bg-timeline group-last:hidden"
                      />
                      <span className="timeline-node flex size-11 shrink-0 items-center justify-center rounded-full border border-red text-red-text">
                        <Icon size={18} />
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-2 rounded-2xl border border-line bg-card p-4">
                        <p className="label flex flex-wrap gap-x-2 text-subtle">
                          <span>{formatRange(item.start, item.end)}</span>
                          <span>·</span>
                          <span className="text-fg-2">{formatDuration(item.start, item.end)}</span>
                        </p>
                        <div className="flex gap-3">
                          <span className="display text-[20px] leading-[1.2] text-red-text">{String(i + 1).padStart(2, "0")}</span>
                          <h3 className="text-sm leading-6 font-semibold tracking-[0.04em] text-red-text uppercase">
                            {item.title} <span className="font-normal text-muted">· {item.org}</span>
                          </h3>
                        </div>
                        <p className="text-sm leading-relaxed text-muted">{item.blurb}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>

            {contributions && (
              <section
                id="github"
                className="github-panel reveal flex flex-col justify-between gap-10 rounded-2xl p-6 sm:p-8 lg:col-span-2 xl:col-span-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  <h2 className="label text-[12px] text-panel-fg">
                    <span className="text-panel-index">05</span> / Github
                  </h2>
                  <a
                    href={links.github}
                    {...external}
                    className="group inline-flex items-center gap-1.5 py-1 text-sm text-panel-fg underline-offset-4 hover:underline focus-visible:outline-panel-fg"
                  >
                    @{githubLogin}
                    <ArrowUpRightIcon
                      size={15}
                      className="transition-[translate] duration-300 ease-(--ease-out) group-hover:translate-x-[3px] group-hover:-translate-y-[3px]"
                    />
                  </a>
                </div>
                <ContributionGraph calendar={contributions} />
              </section>
            )}
          </div>
        </div>
      </main>

      <footer>
        <ContactBand phoneHref={phoneHref} location={location} />
        <FooterLine />
      </footer>
    </>
  );
}
