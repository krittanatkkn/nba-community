// The only code that calls Highlightly.
import type { Purpose } from "./types.ts";

const BASE_URL = "https://nba.highlightly.net";
const ATTEMPTS = 3;

/** One purpose has no requests left today. Work for other purposes can go on. */
export class BudgetSpent extends Error {}

/** Stop the whole run: a rejected key, or a provider that wants us to slow down. */
export class StopSync extends Error {
  readonly failed: boolean;
  constructor(message: string, failed: boolean) {
    super(message);
    this.failed = failed;
  }
}

export interface ProviderOptions {
  key: string;
  useRequest: (purpose: Purpose) => Promise<boolean>;
  recordRemaining: (remaining: number) => Promise<void>;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

export function createProvider(options: ProviderOptions) {
  const send = options.fetch ?? fetch;
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((done) => setTimeout(done, ms)));
  let requests = 0;

  async function get(path: string, params: Record<string, string | number>, purpose: Purpose) {
    const url = new URL(path, BASE_URL);
    for (const [name, value] of Object.entries(params)) url.searchParams.set(name, String(value));

    for (let attempt = 1; ; attempt++) {
      // Retries count too, so every request is paid for before it is sent.
      if (!(await options.useRequest(purpose))) {
        throw new BudgetSpent(`The ${purpose} budget is used up for today`);
      }
      requests++;

      let response: Response | null = null;
      let problem = "network error or timeout";
      try {
        response = await send(url, {
          headers: { "x-rapidapi-key": options.key },
          signal: AbortSignal.timeout(15_000),
        });
        problem = `HTTP ${response.status}`;
      } catch {
        // The error can contain the request, so only a fixed message is logged.
      }

      if (response) {
        const header = response.headers.get("x-ratelimit-requests-remaining");
        if (header !== null && Number.isFinite(Number(header))) {
          await options.recordRemaining(Number(header));
        }
        if (response.ok) return await response.json();
        if (response.status === 401 || response.status === 403) {
          throw new StopSync(`The provider rejected the API key (${problem})`, true);
        }
        if (response.status !== 429 && response.status < 500) {
          throw new Error(`${problem} for ${path}`);
        }
      }
      if (attempt === ATTEMPTS) {
        if (response?.status === 429) throw new StopSync("The provider asked us to slow down", false);
        throw new Error(`${problem} for ${path} after ${ATTEMPTS} attempts`);
      }
      await sleep(2_000 * 3 ** (attempt - 1));
    }
  }

  return { get, requestCount: () => requests };
}

export type Provider = ReturnType<typeof createProvider>;

/** Lists arrive either as an array or as { data, pagination }. */
export function readList<T>(body: unknown): { items: T[]; total: number | null } {
  if (Array.isArray(body)) return { items: body as T[], total: null };
  const { data, pagination } = (body ?? {}) as {
    data?: T[];
    pagination?: { totalCount?: number };
  };
  if (!Array.isArray(data)) throw new Error("The provider sent an unexpected response");
  return { items: data, total: pagination?.totalCount ?? null };
}
