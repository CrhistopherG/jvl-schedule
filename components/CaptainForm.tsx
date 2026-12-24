"use client";

import { useActionState } from "react";
import { setCaptain } from "@/app/admin/actions";

export default function CaptainForm({
  teamId,
  captainId,
  players,
}: {
  teamId: string;
  captainId: string;
  players: { id: string; name: string }[];
}) {
  const [message, formAction, pending] = useActionState(setCaptain, "");

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="team_id" value={teamId} />
      <select
        key={captainId}
        name="captain_id"
        aria-label="Captain"
        defaultValue={captainId}
        className="input flex-1"
      >
        <option value="">No captain</option>
        {players.map((player) => (
          <option key={player.id} value={player.id}>
            {player.name}
          </option>
        ))}
      </select>
      <button disabled={pending} className="btn">
        Assign captain
      </button>
      <p aria-live="polite" className="w-full muted">
        {message}
      </p>
    </form>
  );
}