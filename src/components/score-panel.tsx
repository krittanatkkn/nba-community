import Link from "next/link";
import { LocalTime } from "./local-time";
import { periodCount, periodLabel, statusLabel, winner } from "@/lib/games/score";
import type { Game, TeamLine } from "@/lib/games/types";

function Digits({ value, lit }: { value: number | null; lit: boolean }) {
  if (value === null) return null;
  return (
    <span className="flex gap-1">
      <span className="sr-only">{value}</span>
      {String(value)
        .padStart(3, " ")
        .split("")
        .map((digit, index) => (
          <span
            key={index}
            aria-hidden="true"
            className={`digit ${lit ? "text-amber" : "text-muted"}`}
          >
            {digit}
          </span>
        ))}
    </span>
  );
}

function TeamRow({ line, lit }: { line: TeamLine; lit: boolean }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-3">
      <span className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-muted font-display text-lg font-bold"
        >
          {line.team.initials}
        </span>
        <span className="font-display text-xl leading-tight font-semibold">{line.team.name}</span>
      </span>
      <Digits value={line.score} lit={lit} />
    </div>
  );
}

export function ScorePanel({ game, linked = false }: { game: Game; linked?: boolean }) {
  const won = winner(game);
  const played = game.home.score !== null && game.away.score !== null;
  const periods = Array.from({ length: periodCount(game) }, (_, index) => index);

  return (
    <article
      className="rounded-lg border border-line bg-card p-4"
      aria-label={`${game.away.team.name} at ${game.home.team.name}`}
    >
      <p className={`text-sm font-semibold ${game.status === "in_progress" ? "text-coral" : "text-muted"}`}>
        {statusLabel(game)}
      </p>
      <div className="mt-2 grid gap-1">
        <TeamRow line={game.away} lit={won !== "home"} />
        <TeamRow line={game.home} lit={won !== "away"} />
      </div>
      {played ? (
        <table className="mt-3 w-full border-t border-line text-center text-sm tabular-nums">
          <caption className="sr-only">Points by period</caption>
          <thead className="text-muted">
            <tr>
              <th scope="col" className="py-2 text-left font-normal">
                Team
              </th>
              {periods.map((period) => (
                <th key={period} scope="col" className="py-2 font-normal">
                  {periodLabel(period)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[game.away, game.home].map((line) => (
              <tr key={line.team.id}>
                <th scope="row" className="py-1 text-left font-semibold">
                  <abbr title={line.team.name} className="no-underline">
                    {line.team.initials}
                  </abbr>
                </th>
                {periods.map((period) => (
                  <td key={period} className="py-1">
                    {line.periods[period] ?? "-"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="mt-3 border-t border-line pt-3 text-sm text-muted">
          <LocalTime iso={game.tipOff} />
        </p>
      )}
      {linked && (
        <Link href={`/games/${game.id}`} className="link mt-1 inline-flex min-h-11 items-center">
          Game page
          <span className="sr-only">{` for ${game.away.team.name} at ${game.home.team.name}`}</span>
        </Link>
      )}
    </article>
  );
}
