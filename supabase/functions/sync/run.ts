import { makePlan, seasonOf } from "./plan.ts";
import { BudgetSpent, readList, StopSync, type Provider } from "./provider.ts";
import {
  shapeBoxScore,
  shapeMatch,
  shapeStandings,
  shapeTeam,
  type ProviderBox,
  type ProviderMatch,
  type ProviderStandings,
} from "./shape.ts";
import type { Job, Purpose, Store } from "./types.ts";

const PAGE = 100;
const JOBS_PER_RUN = 6;
/** The free plan stops a function at 150 seconds. Start nothing new after this. */
const START_LIMIT = 75_000;
const HOUR = 3_600_000;

export async function runSync(
  store: Store,
  provider: Provider,
  clock: () => number = Date.now,
): Promise<"skipped" | "ok" | "partial" | "failed"> {
  const state = await store.begin();
  if (!state) return "skipped";

  const startedAt = clock();
  const now = new Date(startedAt).toISOString();
  const season = seasonOf(startedAt);
  const summary: Record<string, number> = {};
  const count = (key: string, amount: number) => (summary[key] = (summary[key] ?? 0) + amount);
  const problems: string[] = [];
  let stopped: StopSync | null = null;

  async function step(name: string, work: () => Promise<void>): Promise<void> {
    if (stopped) return;
    try {
      await work();
    } catch (error) {
      problems.push(`${name}: ${error instanceof Error ? error.message : "unknown error"}`);
      if (error instanceof StopSync) stopped = error;
    }
  }

  async function saveMatches(matches: ProviderMatch[]): Promise<void> {
    const teams = new Map(
      matches.flatMap((match) => [match.homeTeam, match.awayTeam]).map((t) => [t.id, shapeTeam(t)]),
    );
    const games = new Map(matches.map((match) => [match.id, shapeMatch(match, season, now)]));
    if (games.size > 0) await store.saveGames([...teams.values()], [...games.values()]);
    count("games", games.size);
  }

  async function syncDate(date: string, purpose: Purpose): Promise<void> {
    const body = await provider.get(
      "/matches",
      { league: "NBA", date, timezone: "America/New_York", limit: PAGE, offset: 0 },
      purpose,
    );
    await saveMatches(readList<ProviderMatch>(body).items);
  }

  async function runJob(job: Job): Promise<void> {
    if (job.kind === "box_score") {
      const body = await provider.get(`/box-score/${job.ref}`, {}, job.purpose);
      const { players, stats } = shapeBoxScore(readList<ProviderBox>(body).items, job.ref, now);
      if (stats.length === 0) throw new Error("The box score is empty");
      await store.saveBoxScore(players, stats);
      count("box_scores", 1);
      return;
    }
    const body = await provider.get(
      "/matches",
      { league: "NBA", season, limit: PAGE, offset: job.ref },
      job.purpose,
    );
    const { items, total } = readList<ProviderMatch>(body);
    await saveMatches(items);
    const next = job.ref + PAGE;
    if (items.length > 0 && (total === null ? items.length === PAGE : next < total)) {
      await store.queueSeasonPage(next);
    }
  }

  await step("plan", async () => {
    const games = await store.gamesBetween(
      new Date(startedAt - 72 * HOUR).toISOString(),
      new Date(startedAt + 24 * HOUR).toISOString(),
    );
    const plan = makePlan(state, games, startedAt);

    if (plan.scoreDates.length > 0) {
      await step("scores", async () => {
        for (const date of plan.scoreDates) await syncDate(date, "scores");
        await store.mark({ last_scores_at: now });
      });
    }
    if (plan.scheduleDates.length > 0) {
      await step("schedule", async () => {
        for (const date of plan.scheduleDates) await syncDate(date, "tables");
        await store.mark({ last_schedule_at: now, last_scores_at: now });
      });
    }
    if (plan.standings) {
      await step("standings", async () => {
        const tables: ProviderStandings[] = [];
        for (const abbreviation of ["EAST", "WEST"]) {
          const body = await provider.get(
            "/standings",
            { leagueType: "NBA", abbreviation, year: season, limit: 10, offset: 0 },
            "tables",
          );
          tables.push(...readList<ProviderStandings>(body).items);
        }
        const { teams, phases, rows } = shapeStandings(tables, season, now);
        if (rows.length === 0) throw new Error("The standings are empty");
        await store.saveStandings(teams, phases, rows);
        await store.mark({ last_standings_at: now });
        count("standings", rows.length);
      });
    }
    if (plan.loadSeason) {
      await step("season load", async () => {
        await store.queueSeasonPage(0);
        await store.mark({ last_season_load_at: now });
      });
    }
  });

  await step("queue", async () => {
    const spent = new Set<Purpose>();
    for (const job of await store.pendingJobs(JOBS_PER_RUN, now)) {
      if (clock() - startedAt > START_LIMIT) break;
      if (spent.has(job.purpose)) continue;
      try {
        await runJob(job);
        await store.completeJob(job, now);
      } catch (error) {
        // Neither of these is the job's fault, so it keeps its attempts.
        if (error instanceof StopSync) throw error;
        if (error instanceof BudgetSpent) {
          spent.add(job.purpose);
          continue;
        }
        const message = error instanceof Error ? error.message : "unknown error";
        problems.push(`${job.kind} ${job.ref}: ${message}`);
        const wait = 0.5 * HOUR * 2 ** job.attempts;
        await store.failJob(job, message, new Date(startedAt + wait).toISOString());
      }
    }
  });

  const keyRejected = (stopped as StopSync | null)?.failed ?? false;
  const status = keyRejected ? "failed" : problems.length > 0 ? "partial" : "ok";
  await store.finish(
    state.run_id,
    status,
    provider.requestCount(),
    summary,
    problems.length > 0 ? problems.join("\n") : null,
  );
  return status;
}
