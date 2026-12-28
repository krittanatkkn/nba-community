import { describe, expect, it, vi } from "vitest";
import { createProvider } from "../../supabase/functions/sync/provider.ts";
import { runSync } from "../../supabase/functions/sync/run.ts";
import type { Job, Purpose, Store, SyncState } from "../../supabase/functions/sync/types.ts";

const now = Date.parse("2026-12-26T02:00:00Z");
const fresh = new Date(now).toISOString();
const KEY = "test-value-only";

function setup(options: {
  respond: (url: URL) => Response | Promise<Response>;
  state?: Partial<SyncState> | null;
  jobs?: Job[];
  budget?: Partial<Record<Purpose, number>>;
}) {
  const budget = { scores: 45, box_score: 18, tables: 12, backfill: 12, ...options.budget };
  const calls: string[] = [];
  const store = {
    begin: vi.fn(async () =>
      options.state === null
        ? null
        : {
            run_id: 7,
            scores_left: budget.scores,
            last_scores_at: fresh,
            last_schedule_at: fresh,
            last_standings_at: fresh,
            last_season_load_at: fresh,
            ...options.state,
          },
    ),
    useRequest: vi.fn(async (purpose: Purpose) => budget[purpose]-- > 0),
    recordRemaining: vi.fn(async () => {}),
    gamesBetween: vi.fn(async () => [
      { tip_off: "2026-12-26T00:30:00Z", status: "in_progress" as const },
    ]),
    saveGames: vi.fn(async () => {}),
    saveStandings: vi.fn(async () => {}),
    saveBoxScore: vi.fn(async () => {}),
    pendingJobs: vi.fn(async () => options.jobs ?? []),
    queueSeasonPage: vi.fn(async () => {}),
    completeJob: vi.fn(async () => {}),
    failJob: vi.fn(async () => {}),
    mark: vi.fn(async () => {}),
    finish: vi.fn(async () => {}),
  } satisfies Store;
  const provider = createProvider({
    key: KEY,
    useRequest: store.useRequest,
    recordRemaining: store.recordRemaining,
    sleep: async () => {},
    fetch: (async (input: URL) => {
      calls.push(input.pathname + input.search);
      return options.respond(input);
    }) as typeof fetch,
  });
  return { store, calls, run: () => runSync(store, provider, () => now) };
}

const team = (id: number) => ({ id, name: `T${id}`, displayName: `Team ${id}`, abbreviation: `T${id}` });
const match = (id: number) => ({
  id,
  date: "2026-12-26T00:30:00Z",
  homeTeam: team(1),
  awayTeam: team(2),
  state: { description: "Second quarter", score: { homeTeam: [20], awayTeam: [18] } },
});
const list = (items: unknown[], total = items.length) =>
  Response.json({ data: items, pagination: { totalCount: total } });
const box = Response.json([
  {
    team: team(1),
    boxScores: [
      {
        player: { id: 5, name: "Example Player" },
        statistics: [
          { name: "Total Minutes Played", value: 30 },
          { name: "Total Points Scored", value: 12 },
        ],
      },
    ],
  },
]);
const job = (ref: number, purpose: Purpose = "backfill"): Job => ({ kind: "box_score", ref, purpose, attempts: 0 });

describe("runSync", () => {
  it("does nothing while another run holds the lock", async () => {
    const { run, calls, store } = setup({ state: null, respond: () => list([]) });
    expect(await run()).toBe("skipped");
    expect(calls).toEqual([]);
    expect(store.finish).not.toHaveBeenCalled();
  });

  it("fetches one league day while games are on and logs the run", async () => {
    const { run, calls, store } = setup({
      state: { last_scores_at: null },
      respond: () => list([match(1), match(2)]),
    });
    expect(await run()).toBe("ok");
    expect(calls).toHaveLength(1);
    expect(calls[0]).toContain("date=2026-12-25");
    expect(store.mark).toHaveBeenCalledWith({ last_scores_at: fresh });
    expect(store.finish).toHaveBeenCalledWith(7, "ok", 1, { games: 2 }, null);
  });

  it("backs off and stops the run on HTTP 429", async () => {
    const { run, calls, store } = setup({
      state: { last_scores_at: null },
      jobs: [job(1)],
      respond: () => new Response(null, { status: 429 }),
    });
    expect(await run()).toBe("partial");
    expect(calls).toHaveLength(3);
    expect(store.mark).not.toHaveBeenCalled();
    expect(store.failJob).not.toHaveBeenCalled();
  });

  it("recovers from a timeout", async () => {
    let first = true;
    const { run, store } = setup({
      state: { last_scores_at: null },
      respond: () => {
        if (first) {
          first = false;
          throw new DOMException("timed out", "TimeoutError");
        }
        return list([match(1)]);
      },
    });
    expect(await run()).toBe("ok");
    expect(store.finish).toHaveBeenCalledWith(7, "ok", 2, { games: 1 }, null);
  });

  it("reports a rejected key as failed, without logging the key", async () => {
    const { run, store } = setup({
      state: { last_scores_at: null },
      respond: () => new Response(null, { status: 403 }),
    });
    expect(await run()).toBe("failed");
    expect(JSON.stringify(store.finish.mock.calls)).not.toContain(KEY);
  });

  it("sends nothing once a budget is spent, but goes on with other work", async () => {
    const { run, calls, store } = setup({
      state: { last_scores_at: null },
      budget: { scores: 0 },
      jobs: [job(1)],
      respond: () => box.clone(),
    });
    expect(await run()).toBe("partial");
    expect(calls).toEqual(["/box-score/1"]);
    expect(store.saveBoxScore).toHaveBeenCalledOnce();
  });

  it("ends a normal day quietly when the backfill budget runs out", async () => {
    const { run, calls, store } = setup({
      budget: { backfill: 1 },
      jobs: [job(1), job(2), job(3)],
      respond: () => box.clone(),
    });
    expect(await run()).toBe("ok");
    expect(calls).toHaveLength(1);
    expect(store.completeJob).toHaveBeenCalledOnce();
    expect(store.failJob).not.toHaveBeenCalled();
  });

  it("retries a bad job later and carries on with the next", async () => {
    const { run, store } = setup({
      jobs: [job(1), job(2)],
      respond: (url) => (url.pathname.endsWith("/1") ? list([]) : box.clone()),
    });
    expect(await run()).toBe("partial");
    expect(store.failJob).toHaveBeenCalledWith(job(1), "The box score is empty", "2026-12-26T02:30:00.000Z");
    expect(store.completeJob).toHaveBeenCalledWith(job(2), fresh);
  });

  it("walks through the season one page at a time", async () => {
    const { run, calls, store } = setup({
      jobs: [{ kind: "season_page", ref: 100, purpose: "backfill", attempts: 0 }],
      respond: () => list([match(1)], 250),
    });
    await run();
    expect(calls[0]).toContain("offset=100");
    expect(store.queueSeasonPage).toHaveBeenCalledWith(200);
  });
});
