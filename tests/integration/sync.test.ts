import { expect, it } from "vitest";
import { createProvider } from "../../supabase/functions/sync/provider.ts";
import { runSync } from "../../supabase/functions/sync/run.ts";
import { createStore } from "../../supabase/functions/sync/store.ts";
import { localSupabase } from "./local-supabase";

// Runs the real sync against a real database. Only the provider is faked.
// The browser tests in tests/e2e/member.spec.ts then use the rows it leaves behind.
const db = localSupabase();
const hours = (count: number) => new Date(Date.now() + count * 3_600_000).toISOString();
const team = (id: number, name: string, short: string, abbreviation: string) => ({
  id,
  name: short,
  displayName: name,
  abbreviation,
});
const harbor = team(1, "Harbor Lights", "Lights", "HL");
const summit = team(2, "Summit Rams", "Rams", "SR");

const finished = {
  id: 501,
  date: hours(-3),
  awayTeam: harbor,
  homeTeam: summit,
  state: { description: "Finished", score: { awayTeam: [25, 25, 25, 26], homeTeam: [25, 25, 25, 20] } },
};
const upcoming = {
  id: 502,
  date: hours(48),
  awayTeam: summit,
  homeTeam: harbor,
  state: { description: "Scheduled", score: {} },
};
const table = (abbreviation: string, entry: object, wins: number, losses: number) => ({
  abbreviation,
  seasonType: "Regular Season",
  startDate: hours(-1000),
  endDate: hours(1000),
  data: [
    {
      team: entry,
      statistics: [
        { displayName: "Position", value: 1 },
        { displayName: "Wins", value: wins },
        { displayName: "Losses", value: losses },
      ],
    },
  ],
});

function answer(url: URL): unknown {
  if (url.pathname === "/standings") {
    return url.searchParams.get("abbreviation") === "EAST"
      ? [table("EAST", harbor, 21, 9)]
      : [table("WEST", summit, 20, 11)];
  }
  if (url.pathname === "/matches") return { data: [finished, upcoming], pagination: { totalCount: 2 } };
  return [
    {
      team: harbor,
      boxScores: [
        {
          player: { id: 5, name: "Example Player", jersey: 0 },
          statistics: [
            { name: "Total Minutes Played", value: 30 },
            { name: "Total Points Scored", value: 12 },
          ],
        },
      ],
    },
  ];
}

function sync() {
  const store = createStore(db);
  const provider = createProvider({
    key: "test-value-only",
    useRequest: store.useRequest,
    recordRemaining: store.recordRemaining,
    fetch: (async (url: URL) =>
      Response.json(answer(url), { headers: { "x-ratelimit-requests-remaining": "90" } })) as typeof fetch,
  });
  return runSync(store, provider);
}

async function rows(table: string, columns: string) {
  const { data, error } = await db.from(table).select(columns);
  if (error) throw error;
  return data;
}

it("runs once when two runs start together", async () => {
  expect((await Promise.all([sync(), sync()])).sort()).toEqual(["ok", "skipped"]);
  expect(await rows("sync_runs", "status, requests, error")).toEqual([
    { status: "ok", requests: 4, error: null },
  ]);
  expect(await rows("standings", "team_id, wins, losses")).toHaveLength(2);
  expect(await rows("sync_state", "provider_remaining")).toEqual([{ provider_remaining: 90 }]);
});

it("then works through the queue without repeating what is fresh", async () => {
  expect(await sync()).toBe("ok");
  expect(await rows("player_game_stats", "game_id, player_id, points")).toEqual([
    { game_id: 501, player_id: 5, points: 12 },
  ]);
  expect(await rows("games", "id")).toHaveLength(2);
  const { count } = await db
    .from("sync_jobs")
    .select("*", { count: "exact", head: true })
    .is("done_at", null);
  expect(count).toBe(0);
});
