import type { Game } from "@/lib/games/types";
import { ScorePanel } from "./score-panel";

export function GameGrid({ games }: { games: Game[] }) {
  return (
    <ul className="grid items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
      {games.map((game) => (
        <li key={game.id}>
          <ScorePanel game={game} linked />
        </li>
      ))}
    </ul>
  );
}
