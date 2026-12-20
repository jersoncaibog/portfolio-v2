"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import type { Work } from "@/lib/profile";
import { ArrowRightIcon, ImagesIcon } from "./icons";
import { cx, ImagePlaceholder, MetaBadges, SectionLabel } from "./ui";

type Sort = "relevance" | "date";

const SORTS: { value: Sort; label: string }[] = [
  { value: "relevance", label: "Relevance" },
  { value: "date", label: "Date" },
];

// Newest year first. Array.sort is stable, so projects from the same year
// keep their relevance order; projects without a year go last.
function sortWork(items: Work[], sort: Sort) {
  if (sort === "relevance") return items;
  return [...items].sort((a, b) => Number(b.year ?? 0) - Number(a.year ?? 0));
}

function ProjectListView({ items, sort }: { items: Work[]; sort: Sort }) {
  const query = sort === "date" ? "?from=projects&sort=date" : "?from=projects";

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <SectionLabel>Projects</SectionLabel>
        <div className="flex items-center gap-3">
          <span className="label text-subtle">Sort</span>
          <div className="flex rounded-[3px] border border-line-strong p-0.5">
            {SORTS.map((option) => (
              <Link
                key={option.value}
                href={option.value === "date" ? "/projects?sort=date" : "/projects"}
                replace
                scroll={false}
                aria-current={sort === option.value ? "true" : undefined}
                className={cx(
                  "label rounded-[2px] px-3 py-1.5 transition-colors",
                  sort === option.value ? "bg-red text-on-red" : "text-muted hover:text-fg",
                )}
              >
                {option.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
      <ul className="flex flex-col gap-4">
        {sortWork(items, sort).map((item) => {
          const cover = item.images[0];
          return (
            // motion.tsx may set data-reveal before this Suspense boundary hydrates.
            <li key={item.slug} className="reveal" suppressHydrationWarning>
              <Link
                href={`/work/${item.slug}${query}`}
                className="card group grid grid-cols-[112px_minmax(0,1fr)] items-center gap-4 rounded-2xl border border-line bg-card p-3 sm:grid-cols-[220px_minmax(0,1fr)_auto] sm:gap-7 sm:p-4 sm:pr-6 lg:grid-cols-[300px_minmax(0,1fr)_auto]"
              >
                <div className="relative aspect-16/10 overflow-hidden rounded-[10px] border border-line-strong bg-surface transition-colors duration-300 ease-(--ease-out) group-hover:border-red">
                  {cover ? (
                    <Image
                      src={cover.src}
                      alt={cover.alt}
                      fill
                      sizes="(min-width: 1024px) 300px, (min-width: 640px) 220px, 112px"
                      className="object-cover transition-transform duration-500 ease-(--ease-out) motion-safe:group-hover:scale-[1.04]"
                    />
                  ) : (
                    <ImagePlaceholder className="size-full" />
                  )}
                  {item.images.length > 1 && (
                    <span className="absolute right-1.5 bottom-1.5 flex items-center gap-1 rounded-[3px] border border-line-strong bg-overlay px-1.5 py-0.5 text-[10px] text-fg-2">
                      <ImagesIcon size={10} />
                      {item.images.length}
                    </span>
                  )}
                </div>

                <div className="flex min-w-0 flex-col gap-1.5 sm:gap-2">
                  <h2 className="text-[15px] leading-snug font-semibold transition-colors group-hover:text-red-text sm:text-lg">{item.name}</h2>
                  <p className="hidden max-w-[70ch] text-sm leading-relaxed text-muted sm:block">{item.summary}</p>
                  <p className="label text-muted">{item.cardStack.join(" · ")}</p>
                  <MetaBadges year={item.year} org={item.org} />
                </div>

                <div className="hidden items-center sm:flex">
                  <ArrowRightIcon size={22} className="text-red-text transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function ProjectListInner({ items }: { items: Work[] }) {
  const sort: Sort = useSearchParams().get("sort") === "date" ? "date" : "relevance";
  return <ProjectListView items={items} sort={sort} />;
}

// The ?sort param is read on the client, so the page stays prerendered with the
// relevance order as its initial HTML.
export function ProjectList({ items }: { items: Work[] }) {
  return (
    <Suspense fallback={<ProjectListView items={items} sort="relevance" />}>
      <ProjectListInner items={items} />
    </Suspense>
  );
}
