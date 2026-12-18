import Image from "next/image";
import type { ReactNode } from "react";
import { profile } from "@/lib/profile";
import { FeatureCarousel } from "./feature-carousel";
import { AwardIcon, GitHubIcon, GraduationCapIcon, LinkedInIcon, MailIcon, MapPinIcon } from "./icons";
import { ThemeToggle } from "./theme";
import { ImagePlaceholder, NavBar, SectionLabel } from "./ui";

const external = { target: "_blank", rel: "noreferrer" };

export function TopNav() {
  const { links } = profile;
  const navLink = "nav-link py-2 text-muted transition-colors hover:text-red-text";

  return (
    <NavBar>
      <p className="font-medium">{profile.name}</p>
      <nav className="flex items-center gap-4 sm:gap-6">
        <a href={links.github} {...external} className={navLink}>
          GitHub
        </a>
        <a href={links.linkedin} {...external} className={navLink}>
          LinkedIn
        </a>
        {links.resume && (
          <a href={links.resume} {...external} className={navLink}>
            Resume
          </a>
        )}
        <ThemeToggle />
      </nav>
    </NavBar>
  );
}

type HeroProps = {
  githubLogin: string;
  phoneHref: string;
  location: string;
  /** Last year's GitHub contributions, or null when unavailable. */
  contributions: number | null;
};

export function Hero({ githubLogin, phoneHref, location, contributions }: HeroProps) {
  const { contact, links } = profile;
  const [firstName, ...rest] = profile.name.split(" ");
  const education = profile.education[0];

  return (
    <section id="about" className="hero relative isolate flex flex-col overflow-hidden lg:min-h-[calc(100svh-4.625rem)]">
      <p className="wrap hero-in pt-3 text-[13px] text-muted">{profile.title}</p>

      {/* Headline and portrait share one font size, so their overlap holds at any width. */}
      <div className="hero-stage relative -z-10">
        <div aria-hidden="true" className="hero-glow loop" />
        <h1 className="display hero-name">
          <span>{firstName}</span> <span>{rest.join(" ")}</span>
        </h1>
        <div className="hero-portrait">
          {profile.photo ? (
            <Image
              src={profile.photo}
              alt={profile.name}
              fill
              preload
              sizes="45vw"
              className="object-cover"
            />
          ) : (
            <ImagePlaceholder label={profile.initials} className="size-full" />
          )}
        </div>
      </div>

      <div className="wrap mt-auto flex flex-col gap-10 pb-10 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-4 md:max-w-[40rem] md:basis-3/5">
          <SectionLabel index="01" className="hero-in [--i:1]">
            About
          </SectionLabel>
          <p className="hero-in text-2xl font-semibold [--i:2] tracking-tight sm:text-[28px]">{profile.title}</p>
          <p className="hero-in text-sm leading-relaxed text-muted [--i:3]">{profile.about}</p>
          <div className="hero-in flex flex-wrap gap-3 pt-2 [--i:4]">
            <a
              href={links.github}
              {...external}
              className="btn-glow btn-sweep relative isolate inline-flex h-11 items-center gap-2.5 rounded-full bg-red px-6 text-sm font-medium text-on-red transition-[background-color,scale] duration-300 ease-(--ease-out) hover:scale-[1.02] hover:bg-red-hover active:scale-[0.98]"
            >
              <span aria-hidden="true" className="sweep" />
              <GitHubIcon size={16} />
              GitHub
            </a>
            <a
              href={links.linkedin}
              {...external}
              className="btn-glow group relative isolate inline-flex h-11 items-center gap-3 rounded-full border border-red/60 pr-6 pl-1.5 text-sm font-medium text-fg-strong transition-[border-color] duration-300 ease-(--ease-out) hover:border-red"
            >
              <span className="flex size-8 items-center justify-center rounded-full border border-red text-red-text transition-colors duration-300 ease-(--ease-out) group-hover:bg-red group-hover:text-on-red">
                <LinkedInIcon size={14} />
              </span>
              LinkedIn
            </a>
          </div>
        </div>

        <div className="flex flex-col gap-4 md:items-end md:text-right">
          <p className="hero-in flex items-center gap-2 text-[13px] text-fg-2 [--i:5]">
            <MapPinIcon size={15} className="text-red-text" />
            {location}
          </p>
          {contributions !== null && (
            <p className="hero-in text-[13px] text-muted [--i:6]">
              <span className="display block text-5xl text-fg">{contributions.toLocaleString("en-US")}</span> contributions in the
              last year
            </p>
          )}
        </div>
      </div>

      {/* An endless drifting loop on phones and tablets. On desktop it scrolls sideways if the items don't fit. */}
      <div className="border-t border-line">
        <FeatureCarousel label="Contact and education">
          <Feature
            icon={<MailIcon size={18} />}
            title={
              <a href={`mailto:${contact.email}`} className="transition-colors hover:text-red-text">
                {contact.email}
              </a>
            }
          >
            <a href={phoneHref} className="transition-colors hover:text-red-text">
              {contact.phone}
            </a>
          </Feature>
          <Feature icon={<GitHubIcon size={18} />} title="GitHub" href={links.github}>
            @{githubLogin}
          </Feature>
          <Feature icon={<LinkedInIcon size={18} />} title="LinkedIn" href={links.linkedin}>
            {profile.name}
          </Feature>
          <Feature icon={<AwardIcon size={18} />} title={`GWA ${education.gwa}`}>
            {education.honors[0]}
          </Feature>
          <Feature icon={<GraduationCapIcon size={18} />} title={education.short.degree}>
            {education.end}
          </Feature>
        </FeatureCarousel>
      </div>
    </section>
  );
}

function Feature({ icon, title, href, children }: { icon: ReactNode; title: ReactNode; href?: string; children: ReactNode }) {
  const content = (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-line text-red-text transition-colors group-hover:border-red">
        {icon}
      </span>
      <span className="flex flex-col text-[13px] leading-snug whitespace-nowrap">
        <span className="font-semibold text-fg">{title}</span>
        <span className="text-xs text-muted">{children}</span>
      </span>
    </>
  );
  return (
    <li className="flex shrink-0 grow items-center rounded-2xl border border-line bg-card py-2.5 pr-5 pl-2.5">
      {href ? (
        <a href={href} {...external} className="group flex items-center gap-3">
          {content}
        </a>
      ) : (
        <div className="flex items-center gap-3">{content}</div>
      )}
    </li>
  );
}
