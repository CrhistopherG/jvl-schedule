import ActionForm from "./ActionForm";
import { removeMember } from "@/app/team/actions";
import type { Player } from "@/lib/teams";

export default function PlayerList({
  players,
  userId,
  canManage,
}: {
  players: Player[];
  userId?: string;
  canManage: boolean;
}) {
  return (
    <section className="card">
      <h2 className="section-title">Players ({players.length})</h2>
      <ul className="mt-3 divide-y divide-zinc-200 dark:divide-zinc-800">
        {players.map((player) => (
          <li
            key={player.id}
            className="flex items-center justify-between gap-2 py-2"
          >
            <span>
              {player.name}
              {player.isCaptain && (
                <span className="ml-2 rounded-full bg-zinc-900 px-2.5 py-1 text-xs font-medium text-white dark:bg-white dark:text-zinc-900">
                  Captain
                </span>
              )}
              {player.id === userId && <span className="ml-2 muted">You</span>}
            </span>
            {canManage && player.id !== userId && (
              <ActionForm
                action={removeMember}
                confirm={`Remove ${player.name} from the team?`}
              >
                <input type="hidden" name="profile_id" value={player.id} />
                <button className="cursor-pointer text-sm text-red-600 hover:underline">
                  Remove
                </button>
              </ActionForm>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}