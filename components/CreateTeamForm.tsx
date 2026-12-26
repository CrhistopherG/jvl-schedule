"use client";

import { useActionState } from "react";
import { createTeam } from "@/app/admin/actions";

export default function CreateTeamForm() {
  const [message, formAction, pending] = useActionState(createTeam, "");

  return (
    <form action={formAction} className="mt-3 flex max-w-sm flex-col gap-3">
      <label htmlFor="name" className="label">
        Write a name for the new team
      </label>
      <input
        id="name"
        name="name"
        required
        minLength={2}
        maxLength={40}
        className="input"
      />
      <button disabled={pending} className="btn self-start">
        {pending ? "Creating..." : "Create team"}
      </button>
      <p aria-live="polite" className="muted">
        {message}
      </p>
    </form>
  );
}