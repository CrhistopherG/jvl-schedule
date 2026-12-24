"use client";

import { useState } from "react";

export default function CopyLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(window.location.origin + path);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <code className="rounded bg-zinc-100 px-2 py-1 text-sm break-all dark:bg-zinc-800">
        {path}
      </code>
      <button type="button" onClick={handleCopy} className="btn">
        {copied ? "Copied!" : "Copy link"}
      </button>
    </div>
  );
}