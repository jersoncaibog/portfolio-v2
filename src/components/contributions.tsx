import type { ContributionCalendar, ContributionLevel } from "@/lib/github";
import { cx } from "./ui";

// Dark: white tones on the red panel. Light: red tones on a white card. See --graph-* in globals.css.
const LEVEL_CLASS: Record<ContributionLevel, string> = {
  0: "bg-graph-0",
  1: "bg-graph-1",
  2: "bg-graph-2",
  3: "bg-graph-3",
  4: "bg-graph-4",
};

// Phones only show the most recent weeks so the cells stay readable.
const MOBILE_WEEKS = 22;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatDay(date: string, count: number) {
  const label = new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  return `${count === 0 ? "No" : count} contribution${count === 1 ? "" : "s"} on ${label}`;
}

export function ContributionGraph({ calendar }: { calendar: ContributionCalendar }) {
  const { weeks } = calendar;

  return (
    <div className="flex flex-1 flex-col justify-between gap-8">
      <div className="grid grid-flow-col auto-cols-fr gap-0.5 sm:gap-[3px] xl:gap-0.5">
        {weeks.map((week, i) => {
          const month = Number(week[0].date.slice(5, 7)) - 1;
          const prevMonth = i > 0 ? Number(weeks[i - 1][0].date.slice(5, 7)) - 1 : -1;
          // Label the first full week of each month; skip a partial first column.
          const showMonth = i > 0 && month !== prevMonth && i < weeks.length - 2;
          const mobileHidden = i < weeks.length - MOBILE_WEEKS;

          return (
            <div key={week[0].date} className={cx("flex min-w-0 flex-col gap-0.5 sm:gap-[3px] xl:gap-0.5", mobileHidden && "hidden sm:flex")}>
              <span className="h-3.5 overflow-visible text-[10px] leading-none whitespace-nowrap text-graph-label">
                {showMonth ? MONTHS[month] : ""}
              </span>
              {Array.from({ length: 7 }, (_, weekday) => {
                const day = week.find((d) => new Date(`${d.date}T00:00:00Z`).getUTCDay() === weekday);
                return day ? (
                  <span
                    key={weekday}
                    title={formatDay(day.date, day.count)}
                    className={cx("aspect-square rounded-[1px]", LEVEL_CLASS[day.level])}
                  />
                ) : (
                  <span key={weekday} className="aspect-square" />
                );
              })}
            </div>
          );
        })}
      </div>

      <p className="label text-panel-fg">
        <span className="display block text-[clamp(4rem,14vw,6rem)] tracking-normal xl:text-[clamp(4rem,6.5vw,6rem)]">{calendar.total.toLocaleString("en-US")}</span> contributions in the last year
      </p>
    </div>
  );
}
