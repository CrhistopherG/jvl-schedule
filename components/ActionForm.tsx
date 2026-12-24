"use client";

import { useActionState } from "react";

export default function ActionForm({
  action,
  confirm,
  className,
  children,
}: {
  action: (prev: string, formData: FormData) => Promise<string>;
  confirm?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const [message, formAction, pending] = useActionState(action, "");

  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(event) => {
        if (confirm && !window.confirm(confirm)) event.preventDefault();
      }}
    >
      <fieldset disabled={pending} className="contents">
        {children}
      </fieldset>
      {message && (
        <p aria-live="polite" className="w-full muted">
          {message}
        </p>
      )}
    </form>
  );
}