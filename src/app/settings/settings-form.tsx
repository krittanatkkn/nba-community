"use client";

import { useActionState } from "react";
import type { Team } from "@/lib/games/types";
import { saveProfile, type SettingsState } from "./actions";

interface Props {
  displayName: string;
  handle: string;
  favouriteTeamId: number | null;
  teams: Team[];
}

const start: SettingsState = { status: "idle" };

export function SettingsForm({ displayName, handle, favouriteTeamId, teams }: Props) {
  const [state, action, saving] = useActionState(saveProfile, start);
  const problem = (name: keyof NonNullable<SettingsState["fields"]>, help?: string) => ({
    message: state.fields?.[name] ?? help,
    props: {
      id: name,
      name,
      className: "field",
      "aria-invalid": state.fields?.[name] ? true : undefined,
      "aria-describedby": state.fields?.[name] || help ? `${name}-note` : undefined,
    },
    noteClass: state.fields?.[name] ? "text-coral" : "text-muted",
  });
  const team = problem("favouriteTeamId", teams.length ? undefined : "Teams appear after the first data update.");
  const name = problem("displayName");
  const tag = problem("handle", "Letters, numbers and underscores. This is your public address.");

  return (
    <form action={action} className="grid gap-5">
      <div>
        <label htmlFor="favouriteTeamId">Favourite team</label>
        <select {...team.props} defaultValue={favouriteTeamId ?? ""} key={`team-${favouriteTeamId}`}>
          <option value="">No favourite yet</option>
          {teams.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
            </option>
          ))}
        </select>
        {team.message && (
          <p id="favouriteTeamId-note" className={`mt-1 text-sm ${team.noteClass}`}>
            {team.message}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="displayName">Display name</label>
        <input {...name.props} defaultValue={displayName} key={`name-${displayName}`} maxLength={40} required />
        {name.message && (
          <p id="displayName-note" className={`mt-1 text-sm ${name.noteClass}`}>
            {name.message}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="handle">Handle</label>
        <input
          {...tag.props}
          defaultValue={handle}
          key={`handle-${handle}`}
          maxLength={20}
          autoCapitalize="none"
          spellCheck={false}
          required
        />
        <p id="handle-note" className={`mt-1 text-sm ${tag.noteClass}`}>
          {tag.message}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button className="button" disabled={saving}>
          {saving ? "Saving…" : "Save changes"}
        </button>
        <p role="status" className={state.status === "error" ? "text-coral" : ""}>
          {state.message}
        </p>
      </div>
    </form>
  );
}
