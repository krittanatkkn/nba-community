import type { Metadata } from "next";
import Link from "next/link";
import { DataStatus } from "@/components/data-status";
import { Notice } from "@/components/notice";
import { StandingsTable } from "@/components/standings-table";
import { getStandings } from "@/lib/games/source";

export const metadata: Metadata = {
  title: "Standings",
  description: "NBA league table by conference and for the whole league.",
};

const phases = { preseason: "Preseason", regular: "Regular season", playoffs: "Playoffs" };

export default async function StandingsPage({ searchParams }: PageProps<"/standings">) {
  const { view } = await searchParams;
  const league = view === "league";
  const { phase, rows, updatedAt, isSample } = await getStandings();
  const tab = "inline-flex min-h-11 items-center border-b-4 px-1";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h1 className="text-5xl">Standings</h1>
          <p className="mt-1 text-muted">{phases[phase]}</p>
        </div>
        <DataStatus updatedAt={updatedAt} isSample={isSample} />
      </div>
      <nav aria-label="Table" className="flex gap-5">
        <Link
          href="/standings"
          aria-current={league ? undefined : "page"}
          className={`${tab} ${league ? "border-transparent text-muted" : "border-amber"}`}
        >
          Conferences
        </Link>
        <Link
          href="/standings?view=league"
          aria-current={league ? "page" : undefined}
          className={`${tab} ${league ? "border-amber" : "border-transparent text-muted"}`}
        >
          Whole league
        </Link>
      </nav>
      {rows.length === 0 ? (
        <Notice title="No standings yet">They appear after the first data update.</Notice>
      ) : league ? (
        <StandingsTable
          title="Whole league"
          rows={[...rows].sort((a, b) => b.winPct - a.winPct || b.wins - a.wins)}
        />
      ) : (
        <>
          <StandingsTable title="East" rows={rows.filter((row) => row.conference === "EAST")} />
          <StandingsTable title="West" rows={rows.filter((row) => row.conference === "WEST")} />
        </>
      )}
    </div>
  );
}
