import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTeams } from "@/lib/games/source";
import { getProfile } from "@/lib/member";

export const metadata: Metadata = { title: "Fan profile", robots: { index: false } };

export default async function ProfilePage({ params }: PageProps<"/u/[handle]">) {
  const { handle } = await params;
  const profile = /^[a-z0-9_]{3,20}$/.test(handle) ? await getProfile(handle) : null;
  if (!profile) notFound();
  const team = (await getTeams()).find((item) => item.id === profile.favouriteTeamId);

  return (
    <div className="space-y-3">
      <h1 className="text-5xl break-words">{profile.displayName}</h1>
      <p className="text-muted">@{profile.handle}</p>
      <p>{team ? `Follows the ${team.name}` : "No favourite team yet"}</p>
    </div>
  );
}
