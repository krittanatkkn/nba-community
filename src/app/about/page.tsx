import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: "What this site is, and what it is not.",
};

export default function AboutPage() {
  return (
    <div className="max-w-prose space-y-4">
      <h1 className="text-5xl">About</h1>
      <p>
        {site.name} is a place for fans to follow scores, the league table and statistics, and to talk
        about games.
      </p>
      <p>
        {site.disclaimer}. Team names are used only to identify teams. We don’t use logos, player
        photos or video.
      </p>
      <p>
        The site is non-commercial. It has no ads, payments, betting or prizes.
      </p>
      <p>The site is still being built, so the scores shown today are invented examples.</p>
    </div>
  );
}
