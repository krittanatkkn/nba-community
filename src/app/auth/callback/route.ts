import { NextResponse, type NextRequest } from "next/server";
import { getMember } from "@/lib/member";
import { memberDatabase } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const go = (path: string) => {
    const url = request.nextUrl.clone();
    const [pathname, query = ""] = path.split("?");
    url.pathname = pathname;
    url.search = query;
    return NextResponse.redirect(url);
  };

  const code = request.nextUrl.searchParams.get("code");
  const db = await memberDatabase();
  if (!code || !db) return go("/login?problem=cancelled");
  const { error } = await db.auth.exchangeCodeForSession(code);
  if (error) return go("/login?problem=cancelled");

  const member = await getMember();
  return go(member?.favouriteTeamId ? "/" : "/settings");
}
