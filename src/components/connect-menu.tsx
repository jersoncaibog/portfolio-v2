"use client";

import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { ArrowUpRightIcon, ChevronRightIcon, FileTextIcon, GitHubIcon, LinkedInIcon, MailIcon } from "./icons";
import { BUTTON_SOLID, cx, order } from "./ui";

type Props = { email: string; github: string; linkedin: string; resume: string | null };

// Takes its links as props: importing profile.json here would send all of it to the browser.
export function ConnectMenu({ email, github, linkedin, resume }: Props) {
  const options = [
    { label: "Email", href: `mailto:${email}`, detail: email, Icon: MailIcon },
    { label: "GitHub", href: github, detail: null, Icon: GitHubIcon },
    { label: "LinkedIn", href: linkedin, detail: null, Icon: LinkedInIcon },
    // Until links.resume is set in profile.json, Resume opens an email asking for it.
    {
      label: "Resume",
      href: resume ?? `mailto:${email}?subject=${encodeURIComponent("Resume request")}`,
      detail: resume ? null : "On request",
      Icon: FileTextIcon,
    },
  ];
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={root}
      className="relative"
      onBlur={(e) => {
        // Tabbing past the last option closes it.
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="connect-options"
        onClick={() => {
          if (!open) track("connect_opened");
          setOpen(!open);
        }}
        className={cx(BUTTON_SOLID, "cursor-pointer")}
      >
        Connect
        <ChevronRightIcon size={14} className={cx("transition-transform duration-200", open ? "-rotate-90" : "rotate-90")} />
      </button>
      {/* Above the bottom blur (z-20), so short screens don't blur the options. */}
      <ul
        id="connect-options"
        inert={!open}
        className={cx(
          "absolute top-full left-0 z-30 mt-2 w-72 origin-top-left rounded-2xl border border-line bg-surface p-1.5 shadow-lg shadow-black/5 transition duration-200 ease-out dark:shadow-black/40",
          !open && "pointer-events-none opacity-0 motion-safe:blur-sm motion-safe:-translate-y-1 motion-safe:scale-[0.98]",
        )}
      >
        {options.map(({ label, href, detail, Icon }, i) => (
          <li key={label} className={cx(open && "menu-row")} style={order(i)}>
            <a
              href={href}
              {...(detail ? {} : { target: "_blank", rel: "noreferrer" })}
              onClick={() => {
                track("contact_clicked", { method: label, place: "connect" });
                setOpen(false);
              }}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors hover:bg-surface-2"
            >
              <Icon size={16} className="shrink-0 text-muted" />
              <span className="font-medium">{label}</span>
              <span className="ml-auto min-w-0 truncate text-[13px] text-subtle">
                {detail ?? <ArrowUpRightIcon size={14} />}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
