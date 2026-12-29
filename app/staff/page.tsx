import Link from "next/link";
import { redirect } from "next/navigation";
import FeaturedMatch from "@/components/FeaturedMatch";
import LocalTime from "@/components/LocalTime";
import MatchStaff from "@/components/MatchStaff";
import TeamLogo from "@/components/TeamLogo";
import { currentTime } from "@/lib/matches";
import {
  canRecordScore,
  getStaffGames,
  isStaffOpen,
  type StaffGame,
} from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";

export default async function StaffPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/");

  const data = await getStaffGames(auth.claims.sub);
  if (!data) {
    return <p className="card muted">Could not load the matches. Try again.</p>;
  }

  const { viewer } = data;
  if (!viewer.is_admin && !viewer.is_official && !viewer.is_media) {
    redirect("/league-schedule");
  }

  const now = await currentTime();
  const upcoming = data.games.filter((game) => isStaffOpen(game.match, now));
  const isMine = (game: StaffGame) =>
    game.staff.some((person) => person.id === viewer.id);
  const sections = [
    {
      title: "Your matches",
      empty: "You haven't signed up for any match.",
      games: data.games.filter((game) => isMine(game) && !game.match.result),
    },
    {
      title: "Other upcoming matches",
      empty: "No other matches with a time.",
      games: upcoming.filter((game) => !isMine(game)),
    },
  ];

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="page-title">Officials & Media</h1>
          <p className="muted">
            Sign up for upcoming matches. Each match can have up to 2 officials
            and 2 media.
          </p>
        </div>
        {viewer.is_admin && (
          <Link href="/admin/staff" className="btn">
            Manage roles
          </Link>
        )}
      </div>

      {!viewer.is_official && !viewer.is_media && (
        <p className="card muted">
          You don&apos;t have the Official or Media role yet, so you can&apos;t
          sign up. Use Manage roles to give it to yourself or someone else.
        </p>
      )}

      {sections.map(({ title, empty, games }) => (
        <section key={title} className="flex flex-col gap-4">
          <h2 className="section-title">
            {title} ({games.length})
          </h2>
          {games.length === 0 && <p className="card muted">{empty}</p>}
          <ul className="grid gap-4 lg:grid-cols-2">
            {games.map((game) => (
              <li
                key={game.match.id}
                className="card flex min-w-0 flex-col gap-4"
              >
                <Link
                  href={`/matches/${game.match.id}`}
                  className="flex flex-col gap-3 hover:underline"
                >
                  <span className="font-semibold">
                    <LocalTime value={game.match.scheduled_at ?? ""} />
                  </span>
                  {[game.home, game.away].map((team) => (
                    <span
                      key={team.id}
                      className="flex min-w-0 items-center gap-2.5"
                    >
                      <TeamLogo
                        name={team.name}
                        path={team.logo_path}
                        size={32}
                      />
                      <span className="truncate font-medium">{team.name}</span>
                    </span>
                  ))}
                </Link>
                <FeaturedMatch
                  matchId={game.match.id}
                  isFeatured={game.match.is_featured}
                  canEdit={viewer.is_admin || viewer.is_official}
                />
                {canRecordScore(game, viewer, now) && (
                  <Link
                    href={`/matches/${game.match.id}`}
                    className="btn self-start"
                  >
                    Enter the score
                  </Link>
                )}
                <div className="border-t border-zinc-100 pt-4 dark:border-zinc-800">
                  <MatchStaff
                    game={game}
                    viewer={viewer}
                    isOpen={isStaffOpen(game.match, now)}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}