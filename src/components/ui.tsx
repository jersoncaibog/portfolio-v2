import type { ComponentProps, ReactNode } from "react";
import { profile } from "@/lib/profile";

export function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

// Sticky bar at the top of the sheet, on every page.
export function NavBar({ children }: { children: ReactNode }) {
  return (
    <header className="nav-bar sticky top-0 z-40 border-b border-line">
      <span aria-hidden="true" className="scroll-progress" />
      <div className="wrap flex h-14 items-center justify-between gap-4 text-[13px] sm:gap-6">{children}</div>
    </header>
  );
}

// Full-width horizontal band, separated from the previous one by a thin line.
export function Band({ className, children, ...props }: ComponentProps<"section">) {
  return (
    <section className="border-t border-line" {...props}>
      <div className={cx("wrap py-12 sm:py-16", className)}>{children}</div>
    </section>
  );
}

export function SectionLabel({ index, children, className }: { index?: string; children: ReactNode; className?: string }) {
  return (
    <h2 className={cx("label text-[12px] text-fg", className)}>
      {index && <span className="text-red-text">{index}</span>}
      {index && " / "}
      {children}
    </h2>
  );
}

// Label on the left, a thin line (from sm up), and an optional action on the right.
export function SectionHeader({ index, children, action }: { index?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="reveal flex items-center justify-between gap-4 sm:gap-6">
      <SectionLabel index={index}>{children}</SectionLabel>
      <span aria-hidden="true" className="hidden h-px flex-1 bg-line-strong sm:block" />
      {action}
    </div>
  );
}

export function Chip({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
  return (
    <span className="label inline-flex items-center gap-2 rounded-[6px] border border-line-strong bg-card px-2.5 py-1.5 tracking-[0.06em] text-fg-2 transition-[border-color,translate] duration-300 ease-(--ease-out) hover:-translate-y-0.5 hover:border-red">
      {icon}
      {children}
    </span>
  );
}

// Small year / company line on project cards and rows.
export function MetaBadges({ year, org }: { year: string | null; org: string }) {
  return (
    <div className="label flex flex-wrap items-center gap-x-3 gap-y-1 text-subtle">
      {year && <span className="border-r border-line-strong pr-3">{year}</span>}
      <span>{org}</span>
    </div>
  );
}

export function ButtonLink({ primary, className, ...props }: ComponentProps<"a"> & { primary?: boolean }) {
  return (
    <a
      className={cx(
        "label inline-flex items-center justify-center gap-2 rounded-[3px] border px-4 py-2.5 transition-colors",
        primary
          ? "border-red bg-red text-on-red hover:border-red-deep hover:bg-red-deep"
          : "border-line-strong text-fg hover:border-red hover:text-fg-strong",
        className,
      )}
      {...props}
    />
  );
}

// Striped stand-in until real screenshots are added.
export function ImagePlaceholder({ label, className }: { label?: string; className?: string }) {
  return (
    <div className={cx("placeholder-stripes label flex items-center justify-center border border-line text-subtle", className)}>
      {label}
    </div>
  );
}

export function FooterLine() {
  return (
    <div className="border-t border-line">
      <div className="wrap label flex flex-wrap justify-between gap-x-6 gap-y-2 py-6 text-subtle">
        <span>
          © {new Date().getFullYear()} {profile.name}
        </span>
        <span>Built with Next.js · Hosted on Vercel</span>
      </div>
    </div>
  );
}
