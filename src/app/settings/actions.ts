"use server";

import { revalidatePath } from "next/cache";
import { getMember } from "@/lib/member";
import { profileInput } from "@/lib/profile-input";
import { memberDatabase } from "@/lib/supabase/server";

export interface SettingsState {
  status: "idle" | "saved" | "error";
  message?: string;
  fields?: { displayName?: string; handle?: string; favouriteTeamId?: string };
}

export async function saveProfile(_previous: SettingsState, form: FormData): Promise<SettingsState> {
  const [db, member] = await Promise.all([memberDatabase(), getMember()]);
  if (!db || !member) return { status: "error", message: "Your session ended. Sign in again." };

  const input = profileInput.safeParse(Object.fromEntries(form));
  if (!input.success) {
    const fields: SettingsState["fields"] = {};
    for (const issue of input.error.issues) {
      const key = issue.path[0] as keyof NonNullable<SettingsState["fields"]>;
      fields[key] ??= issue.message;
    }
    return { status: "error", message: "Check the marked fields.", fields };
  }

  const { data, error } = await db
    .from("profiles")
    .update({
      display_name: input.data.displayName,
      handle: input.data.handle,
      favourite_team_id: input.data.favouriteTeamId,
    })
    .eq("id", member.id)
    .select("handle");

  if (error?.code === "23505") {
    return { status: "error", message: "Check the marked fields.", fields: { handle: "That handle is taken." } };
  }
  if (error?.code === "23503") {
    return { status: "error", message: "Check the marked fields.", fields: { favouriteTeamId: "Pick a team from the list." } };
  }
  if (error || data.length !== 1) {
    return { status: "error", message: "Your changes weren’t saved. Try again in a moment." };
  }
  revalidatePath("/", "layout");
  return { status: "saved", message: "Changes saved." };
}
