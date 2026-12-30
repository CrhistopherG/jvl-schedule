"use client";

import { useState } from "react";

export default function CopyLink({
  path,
  showPath = true,
}: {
  path: string;
  showPath?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(window.location.origin + path);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {showPath && (
        <code className="rounded bg-zinc-100 px-2 py-1 text-sm break-all dark:bg-zinc-800">
          {path}
        </code>
      )}
      <button type="button" onClick={handleCopy} className="btn">
        {copied ? "Copied!" : "Copy link"}
      </button>
    </div>
  );
}
