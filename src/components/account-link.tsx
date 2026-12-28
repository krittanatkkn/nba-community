import Link from "next/link";
import { getMember } from "@/lib/member";

export function AccountLinkView({ signedIn }: { signedIn: boolean }) {
  return (
    <Link
      href={signedIn ? "/settings" : "/login"}
      className="flex min-h-11 items-center px-2 text-amber sm:px-3"
    >
      {signedIn ? "Settings" : "Sign in"}
    </Link>
  );
}

export async function AccountLink() {
  // The header is on every page, so a database problem must not take the page down.
  const member = await getMember().catch(() => null);
  return <AccountLinkView signedIn={member !== null} />;
}
