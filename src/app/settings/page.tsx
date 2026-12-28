import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/app/auth/actions";
import { getTeams } from "@/lib/games/source";
import { getMember } from "@/lib/member";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Your settings", robots: { index: false } };

export default async function SettingsPage() {
  const member = await getMember();
  if (!member) redirect("/login");
  const teams = await getTeams();

  return (
    <div className="max-w-md space-y-6">
      <h1 className="text-5xl">Your settings</h1>
      <p>
        <Link href={`/u/${member.handle}`} className="link">
          See your public profile
        </Link>
      </p>
      <SettingsForm
        displayName={member.displayName}
        handle={member.handle}
        favouriteTeamId={member.favouriteTeamId}
        teams={teams}
      />
      <form action={signOut} className="border-t border-line pt-5">
        <button className="link min-h-11">Sign out</button>
      </form>
    </div>
  );
}
