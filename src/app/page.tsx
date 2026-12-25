import { Notice } from "@/components/notice";
import { ScorePanel } from "@/components/score-panel";
import { UpdatedAgo } from "@/components/updated-ago";
import { getScoreboard } from "@/lib/games/source";

export default async function HomePage() {
  const { games, updatedAt, isSample } = await getScoreboard();

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h1 className="text-5xl">Scoreboard</h1>
        <p className="text-sm text-muted">
          <UpdatedAgo iso={updatedAt} />
        </p>
      </div>
      {isSample && (
        <p className="mt-4 border-l-4 border-amber pl-3">
          Sample data. These teams and scores are invented while the site is being built.
        </p>
      )}
      <div className="mt-6">
        {games.length === 0 ? (
          <Notice title="No games today">Check back on the next game day.</Notice>
        ) : (
          <ul className="grid items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
            {games.map((game) => (
              <li key={game.id}>
                <ScorePanel game={game} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
