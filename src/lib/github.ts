import "server-only";

export type ContributionDay = { date: string; count: number; level: number };
export type Contributions = { total: number; weeks: ContributionDay[][] };

// The last year of contributions, read from the public calendar on the GitHub profile (no token needed).
// Refreshed once a day. Returns null when GitHub can't be read, so the page just leaves the graph out.
export async function getContributions(profileUrl: string): Promise<Contributions | null> {
  const user = profileUrl.split("/").filter(Boolean).pop();
  try {
    const res = await fetch(`https://github.com/users/${user}/contributions`, {
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const html = await res.text();

    const counts = new Map<string, number>();
    for (const [, id, text] of html.matchAll(/<tool-tip[^>]*\sfor="([^"]+)"[^>]*>([^<]*)</g)) {
      counts.set(id, parseInt(text.replaceAll(",", ""), 10) || 0); // "No contributions on…" is 0
    }

    const days: ContributionDay[] = [];
    for (const [cell] of html.matchAll(/<td[^>]*ContributionCalendar-day[^>]*>/g)) {
      const date = cell.match(/data-date="([^"]+)"/)?.[1];
      const level = cell.match(/data-level="(\d)"/)?.[1];
      const id = cell.match(/\sid="([^"]+)"/)?.[1];
      if (date && level && id) days.push({ date, level: Number(level), count: counts.get(id) ?? 0 });
    }
    if (days.length < 300) return null;

    // GitHub lists the days per weekday; put them in order and split them into weeks, starting on Sunday.
    days.sort((a, b) => a.date.localeCompare(b.date));
    const weeks: ContributionDay[][] = [];
    for (const day of days) {
      if (!weeks.length || new Date(day.date).getUTCDay() === 0) weeks.push([]);
      weeks[weeks.length - 1].push(day);
    }
    return { total: days.reduce((sum, day) => sum + day.count, 0), weeks };
  } catch {
    return null;
  }
}
