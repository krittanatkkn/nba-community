"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { siteUrl } from "@/lib/site";
import { memberDatabase } from "@/lib/supabase/server";

const providers = z.enum(["google", "github"]);

export async function signIn(form: FormData) {
  const provider = providers.safeParse(form.get("provider"));
  const db = await memberDatabase();
  if (!provider.success || !db) redirect("/login?problem=unavailable");

  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host");
  const protocol = list.get("x-forwarded-proto") ?? "http";
  // Supabase only accepts addresses on its redirect list, so a forged host goes nowhere.
  const origin = host ? `${protocol}://${host}` : siteUrl().origin;
  const { data, error } = await db.auth.signInWithOAuth({
    provider: provider.data,
    options: { redirectTo: `${origin}/auth/callback` },
  });
  if (error || !data.url) redirect("/login?problem=unavailable");
  redirect(data.url);
}

export async function signOut() {
  const db = await memberDatabase();
  await db?.auth.signOut({ scope: "local" });
  redirect("/");
}
