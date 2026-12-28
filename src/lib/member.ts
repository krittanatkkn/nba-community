import "server-only";
import { cache } from "react";
import { memberDatabase } from "./supabase/server";

export interface Profile {
  handle: string;
  displayName: string;
  favouriteTeamId: number | null;
}

const COLUMNS = "handle, display_name, favourite_team_id";

interface ProfileRow {
  handle: string;
  display_name: string;
  favourite_team_id: number | null;
}

const toProfile = (row: ProfileRow): Profile => ({
  handle: row.handle,
  displayName: row.display_name,
  favouriteTeamId: row.favourite_team_id,
});

/** The signed-in member, or null. */
export const getMember = cache(async (): Promise<(Profile & { id: string }) | null> => {
  const db = await memberDatabase();
  if (!db) return null;
  const { data: auth } = await db.auth.getClaims();
  const id = auth?.claims.sub;
  if (!id) return null;
  const { data, error } = await db.from("profiles").select(COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not read the member profile: ${error.message}`);
  return data ? { id, ...toProfile(data) } : null;
});

export async function getProfile(handle: string): Promise<Profile | null> {
  const db = await memberDatabase();
  if (!db) return null;
  const { data, error } = await db.from("profiles").select(COLUMNS).eq("handle", handle).maybeSingle();
  if (error) throw new Error(`Could not read a profile: ${error.message}`);
  return data ? toProfile(data) : null;
}
