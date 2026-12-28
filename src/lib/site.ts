export const site = {
  name: "NBA Community",
  description:
    "Scores, league table, player statistics and fan discussion. An unofficial fan project.",
  disclaimer: "Unofficial fan project, not affiliated with the NBA",
} as const;

// Only list pages that exist. Later milestones add theirs here.
export const navigation = [
  { href: "/", label: "Scores" },
  { href: "/schedule", label: "Schedule" },
  { href: "/standings", label: "Standings" },
] as const;

export function siteUrl(): URL {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (configured) return new URL(configured);
  if (vercel) return new URL(`https://${vercel}`);
  return new URL("http://localhost:3000");
}
