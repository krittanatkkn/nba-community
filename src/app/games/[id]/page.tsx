import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DataStatus } from "@/components/data-status";
import { LocalTime } from "@/components/local-time";
import { ScorePanel } from "@/components/score-panel";
import { getGame, getStandings } from "@/lib/games/source";

async function loadGame(params: PageProps<"/games/[id]">["params"]) {
  const { id } = await params;
  return /^\d{1,15}$/.test(id) ? getGame(Number(id)) : null;
}

export async function generateMetadata({ params }: PageProps<"/games/[id]">): Promise<Metadata> {
  const result = await loadGame(params);
  if (!result) return { title: "Game not found" };
  const { home, away } = result.game;
  return {
    title: `${away.team.name} at ${home.team.name}`,
    description: `Score by quarter for ${away.team.name} at ${home.team.name}.`,
  };
}

export default async function GamePage({ params }: PageProps<"/games/[id]">) {
  const result = await loadGame(params);
  if (!result) notFound();
  const { game, updatedAt, isSample } = result;
  const { rows } = await getStandings();
  const sides = [game.away, game.home].map(({ team }) => ({
    team,
    row: rows.find((item) => item.team.id === team.id),
  }));

  return (
    <div className="max-w-2xl space-y-6">
      <div className="space-y-2">
        <h1 className="text-4xl sm:text-5xl">
          {game.away.team.name} at {game.home.team.name}
        </h1>
        <p>
          <LocalTime iso={game.tipOff} />
        </p>
        <DataStatus updatedAt={updatedAt} isSample={isSample} />
      </div>
      <ScorePanel game={game} />
      <section aria-labelledby="season">
        <h2 id="season" className="text-2xl">
          Season so far
        </h2>
        <dl className="mt-2 grid gap-2">
          {sides.map(({ team, row }) => (
            <div key={team.id} className="flex flex-wrap justify-between gap-x-4 border-b border-line py-2">
              <dt className="font-semibold">{team.name}</dt>
              <dd className="text-muted tabular-nums">
                {row
                  ? `${row.wins}-${row.losses}, number ${row.position} in the ${row.conference === "EAST" ? "East" : "West"}`
                  : "No league record"}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <p>
        <Link href="/standings" className="link">
          See the full standings
        </Link>
      </p>
    </div>
  );
}
