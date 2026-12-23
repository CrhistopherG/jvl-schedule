"use client";

import { useActionState } from "react";
import { updateDisplayName } from "@/app/profile/actions";

export default function DisplayNameForm({ currentName }: { currentName: string }) {
  const [message, formAction, pending] = useActionState(updateDisplayName, "");

  return (
    <form action={formAction} className="mt-6 flex max-w-sm flex-col gap-y-3">
      <label htmlFor="display_name">Write down below your Just Volleyball in-gamename</label>
      <input
        id="display_name"
        name="display_name"
        defaultValue={currentName}
        required
        maxLength={24}
        className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700"
      />
      <button
        disabled={pending}
        className="cursor-pointer rounded-lg bg-(--color-primary) px-3 py-2 text-white disabled:opacity-50"
      >
        {pending ? "Saving..." : "Save"}
      </button>
      <p aria-live="polite">{message}</p>
    </form>
  );
}