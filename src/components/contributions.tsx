"use client";

import { useState } from "react";
import { cx } from "@/components/ui";
import type { ContributionDay, Contributions } from "@/lib/github";

const PHONE_WEEKS = 27; // about half a year, so the squares stay readable on a phone
const LEVELS = ["bg-fg/6", "bg-fg/64", "bg-fg/76", "bg-fg/88", "bg-fg"];

const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(date).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });
const plural = (count: number) => `${count.toLocaleString("en-US")} ${count === 1 ? "contribution" : "contributions"}`;

// One square per day. Hovering or tapping a square shows that day in the line below.
export function ContributionGraph({ total, weeks, repositories }: Contributions & { repositories: string }) {
  const [day, setDay] = useState<ContributionDay | null>(null);
  const summary = `${plural(total)} across ${repositories} repositories in the last year`;

  return (
    <div>
      <div role="img" aria-label={`GitHub activity: ${summary}`} className="flex" onPointerLeave={() => setDay(null)}>
        {weeks.map((week, i) => {
          const first = week.find((d) => d.date.endsWith("-01"));
          return (
            <div key={week[0].date} className={cx("relative min-w-0 flex-1 pt-5", i < weeks.length - PHONE_WEEKS && "max-sm:hidden")}>
              {first && i < weeks.length - 2 && (
                <span className="absolute top-0 left-px text-[11px] leading-none text-subtle">{format(first.date, { month: "short" })}</span>
              )}
              {week.map((d) => (
                // The padding is part of the hover area, so the line doesn't flicker between squares.
                <div key={d.date} className="group p-px" onPointerEnter={() => setDay(d)} onPointerDown={() => setDay(d)}>
                  <div className={cx("aspect-square rounded-[2px] outline-fg/50 group-hover:outline", LEVELS[d.level])} />
                </div>
              ))}
            </div>
          );
        })}
      </div>
      {/* Two lines are kept free on phones, so the page doesn't jump when a day is shown. */}
      <p className="mt-4 text-[13px] text-subtle tabular-nums max-sm:min-h-10">
        {day ? `${day.count ? plural(day.count) : "No contributions"} on ${format(day.date, { month: "long", day: "numeric", year: "numeric" })}` : summary}
      </p>
    </div>
  );
}
