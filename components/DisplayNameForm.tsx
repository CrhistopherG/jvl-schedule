"use client";

import { useActionState } from "react";
import { updateDisplayName } from "@/app/profile/actions";

export default function DisplayNameForm({
  currentName,
}: {
  currentName: string;
}) {
  const [message, formAction, pending] = useActionState(updateDisplayName, "");

  return (
    <form action={formAction} className="mt-6 card flex flex-col gap-3">
      <label htmlFor="display_name" className="label">
        Your Just Volleyball in-game name
      </label>
      <input
        id="display_name"
        name="display_name"
        defaultValue={currentName}
        required
        maxLength={24}
        className="input"
      />
      <button disabled={pending} className="btn self-start">
        {pending ? "Saving..." : "Save"}
      </button>
      <p aria-live="polite" className="muted">
        {message}
      </p>
    </form>
  );
}