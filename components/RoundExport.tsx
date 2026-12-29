"use client";

import { useState } from "react";
import { useMounted } from "@/lib/useMounted";

export default function RoundExport({ roundId }: { roundId: string }) {
  const mounted = useMounted();
  const [chosen, setChosen] = useState<string>();
  const [result, setResult] = useState({ src: "", ok: false });

  if (!mounted) {
    return (
      <div className="h-64 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-800" />
    );
  }

  const zone = chosen ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const zones = new Set([zone, ...Intl.supportedValuesOf("timeZone")]);
  const src = `/rounds/${roundId}/image?tz=${encodeURIComponent(zone)}`;
  const finished = result.src === src;
  const ready = finished && result.ok;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end gap-3">
        <label className="label">
          Time zone
          <select
            className="input min-w-64"
            value={zone}
            onChange={(event) => setChosen(event.target.value)}
          >
            {[...zones].sort().map((option) => (
              <option key={option} value={option}>
                {option.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
        <a href={`${src}&download=1`} download className="btn">
          Download PNG
        </a>
      </div>

      {!ready && (
        <p aria-live="polite" className="muted">
          {finished
            ? "Could not create the image. Reload the page to try again."
            : "Creating image..."}
        </p>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={src}
        src={src}
        alt="Matches, times and results of this round"
        className={ready ? "h-auto w-full rounded-xl" : "h-0"}
        onLoad={() => setResult({ src, ok: true })}
        onError={() => setResult({ src, ok: false })}
      />
    </div>
  );
}
