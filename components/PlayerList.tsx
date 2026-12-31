import ActionForm from "@/components/ActionForm";
import { removeMember, setTeamRole } from "@/app/team/actions";
import { ROLE_LABELS, type Player } from "@/lib/teams";

export default function PlayerList({
  teamId,
  players,
  userId,
  canManage,
  isAdmin = false,
}: {
  teamId: string;
  players: Player[];
  userId?: string;
  canManage: boolean;
  isAdmin?: boolean;
}) {
  const canAssignRoles =
    isAdmin ||
    players.some((player) => player.id === userId && player.role === "captain");

  const hasViceCaptain = players.some(
    (player) => player.role === "vice_captain",
  );
  const hasCourtCaptain = players.some(
    (player) => player.role === "court_captain",
  );
  return (
    <section className="card">
      <div className="flex flex-wrap gap-3">
        <h2 className="section-title">Players ({players.length})</h2>
        {canAssignRoles && !hasViceCaptain && (
          <span className="badge bg-red-700 text-white">
            Missing Vice Captain
          </span>
        )}
        {canAssignRoles && !hasCourtCaptain && (
          <span className="badge bg-red-700 text-white">
            Missing Court Captain
          </span>
        )}
      </div>
      {canManage && (
        <p className="mt-1 muted">
          The Vice Captain and Court Captain can also manage the team and agree
          on match times. Only the captain or an admin can assign these roles.
        </p>
      )}
      <ul className="mt-3 divide-y divide-zinc-200 dark:divide-zinc-800">
        {players.map((player) => (
          <li
            key={player.id}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3"
          >
            <span className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="min-w-0 wrap-break-word">{player.name}</span>
              {player.role !== "player" && (
                <span
                  className={`badge ${
                    player.role === "captain"
                      ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                      : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                  }`}
                >
                  {ROLE_LABELS[player.role]}
                </span>
              )}
              {player.id === userId && <span className="muted">You</span>}
            </span>
            {canManage && (
              <span className="flex flex-wrap items-center gap-3">
                {canAssignRoles && player.role !== "captain" && (
                  <ActionForm
                    key={player.role}
                    action={setTeamRole}
                    className="flex flex-wrap items-center gap-2"
                  >
                    <input type="hidden" name="team_id" value={teamId} />
                    <input type="hidden" name="profile_id" value={player.id} />
                    <select
                      name="role"
                      aria-label={`Role of ${player.name}`}
                      defaultValue={player.role}
                      className="input py-1.5"
                    >
                      <option value="player">{ROLE_LABELS.player}</option>
                      <option value="vice_captain">
                        {ROLE_LABELS.vice_captain}
                      </option>
                      <option value="court_captain">
                        {ROLE_LABELS.court_captain}
                      </option>
                    </select>
                    <button className="btn-secondary py-1.5">Save</button>
                  </ActionForm>
                )}
                {player.id !== userId &&
                  (isAdmin || player.role !== "captain") && (
                    <ActionForm
                      action={removeMember}
                      confirm={`Remove ${player.name} from the team?`}
                    >
                      <input
                        type="hidden"
                        name="profile_id"
                        value={player.id}
                      />
                      <button className="cursor-pointer text-sm text-red-600 hover:underline">
                        Remove
                      </button>
                    </ActionForm>
                  )}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
