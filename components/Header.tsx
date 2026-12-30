import Image from "next/image";
import Link from "next/link";
import NavLink from "./NavLink";

import LoginButton from "./LoginButton";
import { signOut } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/server";

export default async function Header() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;

  const { data: profile } = userId
    ? await supabase
        .from("profiles")
        .select(
          "username, display_name, is_admin, is_official, is_media, is_card_maker",
        )
        .eq("id", userId)
        .maybeSingle()
    : { data: null };

  return (
    <header className="sticky top-0 z-30 w-full border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-700 dark:bg-black/80">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-1 px-5 py-2 text-sm leading-6 font-semibold text-zinc-900 sm:py-3 dark:text-zinc-100">
        <Link href="/" className="mr-auto flex items-center gap-x-1 font-bold">
          <Image
            className="h-auto w-10 sm:w-12"
            src="/jvl-logo.png"
            alt="JVL logo"
            width={50}
            height={50}
          />
          <span className="text-lg">
            JVL
            <span className="ms-1 text-primary">Schedule</span>
          </span>
        </Link>

        {userId && (
          <nav className="order-last flex w-full justify-between gap-x-2 overflow-x-auto py-1 whitespace-nowrap sm:order-none sm:w-auto sm:gap-x-4">
            {profile?.is_admin && <NavLink href="/admin">Admin</NavLink>}
            {(profile?.is_admin ||
              profile?.is_official ||
              profile?.is_media) && (
              <NavLink href="/staff">Officials & Media</NavLink>
            )}
            {profile?.is_card_maker && !profile.is_admin && (
              <NavLink href="/card-studio">Card Studio</NavLink>
            )}
            <NavLink href="/league-schedule">League Schedule</NavLink>
            <NavLink href="/standings">Standings</NavLink>
            <NavLink href="/matches">Matches</NavLink>
            <NavLink href="/team">Team</NavLink>
          </nav>
        )}

        {userId ? (
          <div className="flex items-center gap-x-4 whitespace-nowrap">
            <span className="max-w-24 truncate py-1 sm:max-w-32">
              <NavLink href="/profile">
                {profile?.display_name ?? profile?.username ?? "Profile"}
              </NavLink>
            </span>
            <form action={signOut}>
              <button className="cursor-pointer text-zinc-500" type="submit">
                Sign out
              </button>
            </form>
          </div>
        ) : (
          <LoginButton />
        )}
      </div>
    </header>
  );
}
