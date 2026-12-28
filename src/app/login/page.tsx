import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signIn } from "@/app/auth/actions";
import { Notice } from "@/components/notice";
import { getMember } from "@/lib/member";
import { publicConfig } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to pick a favourite team and join the discussion.",
};

const problems: Record<string, string> = {
  cancelled: "Sign-in didn’t finish. Try again.",
  unavailable: "Sign-in isn’t available right now. Try again later.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { problem } = await searchParams;
  if (await getMember()) redirect("/settings");

  return (
    <div className="max-w-md space-y-5">
      <h1 className="text-5xl">Sign in</h1>
      {typeof problem === "string" && problems[problem] && (
        <p role="alert" className="border-l-4 border-coral pl-3">
          {problems[problem]}
        </p>
      )}
      {publicConfig() ? (
        <>
          <p>Pick a favourite team and join the discussion. You can read everything without an account.</p>
          <form action={signIn} className="grid gap-3">
            <button name="provider" value="google" className="button justify-center">
              Continue with Google
            </button>
            <button name="provider" value="github" className="button justify-center">
              Continue with GitHub
            </button>
          </form>
          <p className="text-sm text-muted">
            We never show your email address. You start with a random handle, which you can change.
          </p>
        </>
      ) : (
        <Notice title="Sign-in is off">This copy of the site runs on sample data, so there are no accounts.</Notice>
      )}
    </div>
  );
}
