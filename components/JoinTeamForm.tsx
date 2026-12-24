"use client";

import { useActionState } from "react";
import { joinTeam } from "@/app/join/actions";

export default function JoinTeamForm({ code }: { code?: string }) {
  const [message, formAction, pending] = useActionState(joinTeam, "");

  return (
    <form action={formAction} className="flex w-full flex-col gap-3">
      <div className="flex justify-center gap-2">
        {code ? (
          <input type="hidden" name="code" value={code} />
        ) : (
          <input
            name="code"
            aria-label="Invite code"
            placeholder="Invite code"
            required
            className="input min-w-0 flex-1"
          />
        )}
        <button disabled={pending} className="btn">
          {pending ? "Joining..." : "Join team"}
        </button>
      </div>
      <p aria-live="polite" className="text-sm text-red-600">
        {message}
      </p>
    </form>
  );
}