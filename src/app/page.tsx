import Link from "next/link";
import { Suspense } from "react";
import { DataStatus } from "@/components/data-status";
import { FavouriteTeam } from "@/components/favourite-team";
import { GameGrid } from "@/components/game-grid";
import { Notice } from "@/components/notice";
import { formatDay } from "@/lib/games/calendar";
import { getScoreboard } from "@/lib/games/source";

export default async function HomePage() {
  const { day, games, updatedAt, isSample } = await getScoreboard();

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h1 className="text-5xl">Scoreboard</h1>
          <p className="mt-1 text-muted">{formatDay(day)}</p>
        </div>
        <DataStatus updatedAt={updatedAt} isSample={isSample} />
      </div>
      <Suspense fallback={null}>
        <FavouriteTeam />
      </Suspense>
      <div className="mt-6">
        {games.length === 0 ? (
          <Notice title={updatedAt ? "No games today" : "Scores are on their way"}>
            {updatedAt ? (
              <Link href="/schedule" className="link">
                See the schedule
              </Link>
            ) : (
              "The first update hasn’t run yet. Check back soon."
            )}
          </Notice>
        ) : (
          <GameGrid games={games} />
        )}
      </div>
    </>
  );
}
