import { joinMatch, leaveMatch } from "@/app/staff/actions";
import ActionForm from "@/components/ActionForm";
import StreamForm from "@/components/StreamForm";
import {
  STAFF_LIMIT,
  type StaffGame,
  type StaffRole,
  type StaffViewer,
} from "@/lib/staff";

const ROLES: { role: StaffRole; title: string; button: string }[] = [
  { role: "official", title: "Officials", button: "Sign up as official" },
  { role: "media", title: "Media", button: "Sign up as media" },
];

export default function MatchStaff({
  game,
  viewer,
  isOpen,
}: {
  game: StaffGame;
  viewer: StaffViewer;
  isOpen: boolean;
}) {
  const { match, staff, isOwnTeam, overlaps } = game;
  const isSignedUp = staff.some((person) => person.id === viewer.id);
  const hasRole = viewer.is_official || viewer.is_media;
  const overlapText = overlaps.join(", ");

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {ROLES.map(({ role, title, button }) => {
          const people = staff.filter((person) => person.role === role);
          const canJoin =
            isOpen &&
            !isSignedUp &&
            people.length < STAFF_LIMIT &&
            (role === "official"
              ? viewer.is_official && !isOwnTeam
              : viewer.is_media);

          return (
            <div key={role} className="flex min-w-0 flex-col gap-2">
              <h3 className="text-sm font-semibold">
                {title}{" "}
                <span className="font-normal text-zinc-500 dark:text-zinc-400">
                  {people.length}/{STAFF_LIMIT}
                </span>
              </h3>
              {people.length === 0 && <p className="muted">Nobody yet.</p>}
              {people.map((person) => {
                const isMe = person.id === viewer.id;
                return (
                  <div key={person.id} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-3">
                      <span className="min-w-0 truncate text-sm">
                        {person.name}
                        {isMe && " (you)"}
                      </span>
                      {(viewer.is_admin || (isMe && isOpen)) && (
                        <ActionForm
                          action={leaveMatch}
                          confirm={
                            isMe
                              ? "Leave this match?"
                              : `Remove ${person.name} from this match?`
                          }
                        >
                          <input
                            type="hidden"
                            name="match_id"
                            value={match.id}
                          />
                          <input
                            type="hidden"
                            name="profile_id"
                            value={person.id}
                          />
                          <button className="cursor-pointer text-sm font-medium text-red-700 hover:underline dark:text-red-400">
                            {isMe ? "Leave" : "Remove"}
                          </button>
                        </ActionForm>
                      )}
                    </div>
                    {role === "media" && (
                      <StreamForm
                        matchId={match.id}
                        person={person}
                        isMe={isMe}
                        isAdmin={viewer.is_admin}
                      />
                    )}
                  </div>
                );
              })}
              {canJoin && (
                <ActionForm
                  action={joinMatch}
                  confirm={
                    overlapText
                      ? `This match overlaps with ${overlapText}. Sign up anyway?`
                      : undefined
                  }
                >
                  <input type="hidden" name="match_id" value={match.id} />
                  <input type="hidden" name="role" value={role} />
                  <button className="btn-secondary">{button}</button>
                </ActionForm>
              )}
            </div>
          );
        })}
      </div>
      {isOpen && hasRole && overlapText && (
        <p className="rounded-xl bg-amber-100 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-300">
          Overlaps with {overlapText}.
        </p>
      )}
      {isOpen && viewer.is_official && isOwnTeam && (
        <p className="muted">You can&apos;t officiate your own team.</p>
      )}
    </div>
  );
}