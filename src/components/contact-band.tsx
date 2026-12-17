import Image from "next/image";
import type { ReactNode } from "react";
import { profile } from "@/lib/profile";
import { ArrowRightIcon, GitHubIcon, LinkedInIcon, MailIcon, MapPinIcon, PhoneIcon } from "./icons";

export function ContactBand({ phoneHref, location }: { phoneHref: string; location: string }) {
  const { contact, links } = profile;
  const mailHref = `mailto:${contact.email}`;

  return (
    // overflow-clip, not hidden: hidden would make this the scroller that .reveal tracks.
    <div className="relative isolate overflow-clip border-t border-line">
      <div className="wrap grid gap-12 pt-14 pb-10 sm:pt-20 md:grid-cols-2 md:items-center lg:grid-cols-[4fr_4fr_minmax(0,5fr)] lg:gap-10 lg:py-20">
        <div className="reveal flex flex-col items-start">
          <div className="relative">
            <h2 className="display text-[clamp(4rem,20vw,7rem)] md:text-[clamp(5rem,8.4vw,8rem)]">
              {profile.name.split(" ").map((part, i) => (
                <span key={part}>
                  {i > 0 && " "}
                  <span className="block">{part}</span>
                </span>
              ))}
            </h2>
            <Sparkle className="absolute top-1 left-full ml-3 size-6 text-red lg:size-7" />
          </div>
          <p className="mt-4 text-sm text-muted">{profile.title}</p>
          <a
            href={mailHref}
            aria-label={`Email ${contact.email}`}
            className="group mt-8 flex size-14 items-center justify-center rounded-full border border-red text-red-text transition-colors hover:bg-red hover:text-on-red"
          >
            <ArrowRightIcon size={22} className="transition-transform group-hover:translate-x-0.5" />
          </a>
        </div>

        <ul className="reveal flex flex-col divide-y divide-contact-divider">
          <ContactRow href={mailHref} icon={<MailIcon size={18} />}>
            {contact.email}
          </ContactRow>
          <ContactRow href={phoneHref} icon={<PhoneIcon size={18} />}>
            {contact.phone}
          </ContactRow>
          <ContactRow icon={<MapPinIcon size={18} />}>{location}</ContactRow>
          <ContactRow href={links.github} icon={<GitHubIcon size={18} />} newTab>
            GitHub
          </ContactRow>
          <ContactRow href={links.linkedin} icon={<LinkedInIcon size={18} />} newTab>
            LinkedIn
          </ContactRow>
        </ul>

        {/* Below the list on small screens. On desktop it is sized to the list's height and may
            run off the right edge. */}
        <div className="reveal relative -z-10 w-[82vw] max-w-[34rem] justify-self-center md:col-span-2 lg:col-span-1 lg:w-[32rem] lg:max-w-none lg:justify-self-start">
          <Laptop />
        </div>
      </div>
    </div>
  );
}

// The screen shows public/hero-preview.png, a 1440x900 screenshot of the hero.
// Retake it when the hero changes.
function Laptop() {
  return (
    <div className="laptop relative">
      <div aria-hidden="true" className="glow absolute -inset-x-[18%] -inset-y-[28%]" />
      <div className="laptop-body relative">
        <div className="laptop-lid">
          <div className="relative aspect-16/10 laptop-screen overflow-hidden rounded-[0.35rem]">
            <Image
              src="/hero-preview.png"
              alt="Preview of the portfolio hero"
              fill
              sizes="(min-width: 1024px) 32rem, (min-width: 640px) 34rem, 82vw"
              className="object-cover"
            />
            <div aria-hidden="true" className="laptop-glare absolute inset-0" />
          </div>
        </div>
        <div aria-hidden="true" className="laptop-base" />
        <div aria-hidden="true" className="laptop-reflection" />
      </div>
    </div>
  );
}

function Sparkle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 0c.9 7.2 4.8 11.1 12 12-7.2.9-11.1 4.8-12 12-.9-7.2-4.8-11.1-12-12C7.2 11.1 11.1 7.2 12 0Z" />
    </svg>
  );
}

function ContactRow({ href, icon, newTab, children }: { href?: string; icon: ReactNode; newTab?: boolean; children: ReactNode }) {
  const content = (
    <>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-red text-red-text transition-colors group-hover:bg-red group-hover:text-on-red">
        {icon}
      </span>
      <span className="min-w-0 break-words">{children}</span>
    </>
  );
  return (
    <li className="text-[15px] text-fg-strong">
      {href ? (
        <a
          href={href}
          {...(newTab && { target: "_blank", rel: "noreferrer" })}
          className="group flex items-center gap-4 py-3.5 transition-colors hover:text-red-text"
        >
          {content}
        </a>
      ) : (
        <span className="flex items-center gap-4 py-3.5">{content}</span>
      )}
    </li>
  );
}
