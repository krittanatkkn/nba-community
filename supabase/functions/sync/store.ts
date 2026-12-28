// The Store on top of Supabase. Every write is an upsert, so a repeated run is harmless.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Job, Store, SyncState } from "./types.ts";

const MAX_ATTEMPTS = 6;

export function createStore(db: SupabaseClient): Store {
  async function run<T>(name: string, query: PromiseLike<{ data: T; error: { message: string } | null }>) {
    const { data, error } = await query;
    if (error) throw new Error(`Database, ${name}: ${error.message}`);
    return data;
  }
  async function upsert(table: string, rows: object[], onConflict: string): Promise<void> {
    if (rows.length > 0) await run(table, db.from(table).upsert(rows, { onConflict }));
  }

  return {
    begin: async () => (await run("begin", db.rpc("begin_sync"))) as SyncState | null,
    useRequest: async (purpose) =>
      (await run("budget", db.rpc("use_api_request", { p_purpose: purpose }))) === true,
    recordRemaining: async (remaining) => {
      await run(
        "remaining",
        db
          .from("sync_state")
          .update({ provider_remaining: remaining, provider_checked_at: new Date().toISOString() })
          .eq("only_row", true),
      );
    },
    gamesBetween: async (from, to) =>
      (await run(
        "games",
        db.from("games").select("tip_off, status").gte("tip_off", from).lte("tip_off", to),
      )) ?? [],
    saveGames: async (teams, games) => {
      await upsert("teams", teams, "id");
      await upsert("games", games, "id");
    },
    saveStandings: async (teams, phases, rows) => {
      await upsert("teams", teams, "id");
      await upsert("season_phases", phases, "season,phase");
      await upsert("standings", rows, "season,phase,team_id");
    },
    saveBoxScore: async (players, stats) => {
      await upsert("players", players, "id");
      await upsert("player_game_stats", stats, "game_id,player_id");
    },
    pendingJobs: async (limit, now) =>
      ((await run(
        "queue",
        db
          .from("sync_jobs")
          .select("kind, ref, purpose, attempts")
          .is("done_at", null)
          .lte("run_after", now)
          .lt("attempts", MAX_ATTEMPTS)
          // Recent games ("box_score") before the "backfill", and season pages first within that.
          .order("purpose", { ascending: false })
          .order("kind", { ascending: false })
          .order("run_after")
          .limit(limit),
      )) ?? []) as Job[],
    queueSeasonPage: async (offset) => {
      await upsert(
        "sync_jobs",
        [
          {
            kind: "season_page",
            ref: offset,
            purpose: "backfill",
            attempts: 0,
            done_at: null,
            last_error: null,
            run_after: new Date().toISOString(),
          },
        ],
        "kind,ref",
      );
    },
    completeJob: async (job, now) => {
      await run(
        "complete job",
        db
          .from("sync_jobs")
          .update({ done_at: now, last_error: null })
          .eq("kind", job.kind)
          .eq("ref", job.ref),
      );
    },
    failJob: async (job, error, runAfter) => {
      await run(
        "fail job",
        db
          .from("sync_jobs")
          .update({ attempts: job.attempts + 1, last_error: error.slice(0, 500), run_after: runAfter })
          .eq("kind", job.kind)
          .eq("ref", job.ref),
      );
    },
    mark: async (marks) => {
      await run("mark", db.from("sync_state").update(marks).eq("only_row", true));
    },
    finish: async (runId, status, requests, summary, error) => {
      await run(
        "finish",
        db.rpc("finish_sync", {
          p_run_id: runId,
          p_status: status,
          p_requests: requests,
          p_summary: summary,
          p_error: error,
        }),
      );
    },
  };
}
