import Link from "next/link";
import { addDays } from "@/lib/games/calendar";
import { getClock, getSchedule, getStandings } from "@/lib/games/source";
import { getMember } from "@/lib/member";
import { LocalTime } from "./local-time";

/** The signed-in member's team, its record and its next game. */
export async function FavouriteTeam() {
  const member = await getMember();
  if (!member) return null;
  if (member.favouriteTeamId === null) {
    return (
      <p className="mt-4">
        <Link href="/settings" className="link">
          Pick a favourite team
        </Link>{" "}
        to see it here first.
      </p>
    );
  }

  const { day: today } = await getClock();
  const [{ rows }, { games }] = await Promise.all([
    getStandings(),
    getSchedule(today, addDays(today, 14), member.favouriteTeamId),
  ]);
  const row = rows.find((item) => item.team.id === member.favouriteTeamId);
  if (!row) return null;
  const next = games.find((game) => game.status === "scheduled");
  const opponent = next && (next.home.team.id === row.team.id ? next.away.team : next.home.team);

  return (
    <section aria-label="Your team" className="mt-6 rounded-lg border border-line bg-card p-4">
      <h2 className="text-2xl">
        {row.team.name} <span className="text-amber">{`${row.wins}-${row.losses}`}</span>
      </h2>
      <p className="mt-1 text-muted">
        {next && opponent ? (
          <>
            Next: {next.home.team.id === row.team.id ? "vs" : "at"}{" "}
            <Link href={`/games/${next.id}`} className="link">
              {opponent.name}
            </Link>
            , <LocalTime iso={next.tipOff} />
          </>
        ) : (
          "No game in the next two weeks"
        )}
      </p>
    </section>
  );
}
