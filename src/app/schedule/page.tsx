import type { Metadata } from "next";
import Link from "next/link";
import { DataStatus } from "@/components/data-status";
import { GameGrid } from "@/components/game-grid";
import { Notice } from "@/components/notice";
import { addDays, formatDay, groupByDay, parseDay } from "@/lib/games/calendar";
import { getClock, getSchedule, getTeams } from "@/lib/games/source";

export const metadata: Metadata = {
  title: "Schedule",
  description: "NBA results and upcoming games by day and team, in your own time zone.",
};

export default async function SchedulePage({ searchParams }: PageProps<"/schedule">) {
  const params = await searchParams;
  const [{ now, day: today }, teams] = await Promise.all([getClock(), getTeams()]);
  const team = teams.find((item) => String(item.id) === params.team);
  const from = parseDay(params.from, now) ?? today;
  // One team plays every two or three days, so show it a month at a time.
  const span = team ? 30 : 7;
  const to = addDays(from, span - 1);
  const { games, updatedAt, isSample } = await getSchedule(from, to, team?.id ?? null);
  const href = (date: string) => `/schedule?from=${date}${team ? `&team=${team.id}` : ""}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h1 className="text-5xl">Schedule</h1>
          <p className="mt-1 text-muted">
            {formatDay(from, "short")} to {formatDay(to, "short")}, by US game day. Times are in your time zone.
          </p>
        </div>
        <DataStatus updatedAt={updatedAt} isSample={isSample} />
      </div>
      <form className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="from" value={from} />
        <div className="min-w-0 flex-1 sm:max-w-xs">
          <label htmlFor="team">Team</label>
          <select id="team" name="team" className="field" defaultValue={team?.id ?? ""} key={team?.id}>
            <option value="">All teams</option>
            {teams.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
        <button className="button">Show games</button>
      </form>
      <nav aria-label="Dates" className="flex flex-wrap justify-between gap-3">
        <Link href={href(addDays(from, -span))} className="link inline-flex min-h-11 items-center">
          Earlier
        </Link>
        <Link href={href(today)} className="link inline-flex min-h-11 items-center">
          Today
        </Link>
        <Link href={href(addDays(from, span))} className="link inline-flex min-h-11 items-center">
          Later
        </Link>
      </nav>
      {games.length === 0 ? (
        <Notice title="No games in these dates">Try earlier or later dates, or another team.</Notice>
      ) : (
        groupByDay(games).map((day) => (
          <section key={day.date} aria-labelledby={`day-${day.date}`}>
            <h2 id={`day-${day.date}`} className="mb-3 text-2xl">
              {formatDay(day.date)}
            </h2>
            <GameGrid games={day.games} />
          </section>
        ))
      )}
    </div>
  );
}
