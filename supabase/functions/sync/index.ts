// Entry point on Supabase. Keep decisions in the other files, where they are tested.
import { createClient } from "@supabase/supabase-js";
import { createProvider } from "./provider.ts";
import { runSync } from "./run.ts";
import { createStore } from "./store.ts";

function requireEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

function secretKey(): string {
  const keys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (keys) return JSON.parse(keys).default;
  return requireEnv("SUPABASE_SECRET_KEY");
}

async function sameToken(given: string, expected: string): Promise<boolean> {
  const digest = async (text: string) =>
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  const [a, b] = await Promise.all([digest(given), digest(expected)]);
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
  return difference === 0;
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const token = request.headers.get("x-sync-token") ?? "";
  if (!(await sameToken(token, requireEnv("SYNC_TOKEN")))) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const client = createClient(requireEnv("SUPABASE_URL"), secretKey(), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const store = createStore(client);
    const provider = createProvider({
      key: requireEnv("HIGHLIGHTLY_API_KEY"),
      useRequest: store.useRequest,
      recordRemaining: store.recordRemaining,
    });
    return Response.json({ result: await runSync(store, provider) });
  } catch (error) {
    console.error("Sync failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ result: "failed" }, { status: 500 });
  }
});
