import { cacheLife } from "next/cache";
import { sampleScoreboard } from "./fixtures";
import type { Scoreboard } from "./types";

/** M1 replaces the sample with a Postgres query. Pages must not call the provider. */
export async function getScoreboard(): Promise<Scoreboard> {
  "use cache";
  cacheLife("minutes");
  return sampleScoreboard(Date.now());
}
