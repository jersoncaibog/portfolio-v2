"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import type { Work } from "@/lib/profile";
import { Reveal } from "./reveal";
import { TechRow } from "./tech-icon";
import { cx, ImagePlaceholder } from "./ui";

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
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-subtle">{items.length} projects</p>
        <div role="group" aria-label="Sort projects" className="flex rounded-xl border border-line p-1">
          {SORTS.map((option) => (
            <Link
              key={option.value}
              href={option.value === "date" ? "/projects?sort=date" : "/projects"}
              replace
              scroll={false}
              aria-current={sort === option.value ? "true" : undefined}
              className={cx(
                "rounded-lg px-3 py-1 text-[13px] transition-colors",
                sort === option.value ? "bg-surface-2 text-fg" : "text-subtle hover:text-fg",
              )}
            >
              {option.label}
            </Link>
          ))}
        </div>
      </div>
      <ul className="mt-6 flex flex-col gap-7">
        {sortWork(items, sort).map((item) => {
          const cover = item.images[0];
          return (
            <li key={item.slug}>
              <Reveal>
                <Link
                  href={`/work/${item.slug}${query}`}
                  className="group grid grid-cols-[104px_minmax(0,1fr)] items-start gap-4 sm:grid-cols-[176px_minmax(0,1fr)] sm:gap-5"
                >
                  <div className="relative aspect-16/10 overflow-hidden rounded-lg border border-line bg-surface-2">
                    {cover ? (
                      <Image
                        src={cover.src}
                        alt={cover.alt}
                        fill
                        sizes="(min-width: 640px) 176px, 104px"
                        className="object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.02]"
                      />
                    ) : (
                      <ImagePlaceholder className="size-full" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[15px] leading-snug font-medium tracking-tight">{item.name}</h2>
                    <p className="mt-0.5 text-sm text-muted">{item.tagline}</p>
                    <p className="mt-0.5 text-[13px] text-subtle">{[item.org, item.year].filter(Boolean).join(", ")}</p>
                    <TechRow stack={item.stack} className="mt-2.5 flex flex-wrap items-center gap-2.5 text-subtle" />
                  </div>
                </Link>
              </Reveal>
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
