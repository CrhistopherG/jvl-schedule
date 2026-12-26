"use client";

import { useMounted } from "@/lib/useMounted";

const FORMATS = {
  full: {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  },
  date: { weekday: "short", day: "numeric", month: "short" },
} satisfies Record<string, Intl.DateTimeFormatOptions>;

export function formatLocal(value: string, format: keyof typeof FORMATS) {
  return new Date(value).toLocaleString("en", FORMATS[format]);
}

export function ZoneBadge({ value }: { value?: string }) {
  const mounted = useMounted();
  if (!mounted) return null;

  const date = value ? new Date(value) : new Date();
  const zone = new Intl.DateTimeFormat("en", { timeZoneName: "shortOffset" })
    .formatToParts(date)
    .find((part) => part.type === "timeZoneName")?.value;

  return (
    <span
      title={Intl.DateTimeFormat().resolvedOptions().timeZone}
      className="ml-1 rounded bg-zinc-100 px-1 py-px text-[0.7em] font-medium whitespace-nowrap text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
    >
      {zone}
    </span>
  );
}

export default function LocalTime({
  value,
  format = "full",
}: {
  value: string;
  format?: keyof typeof FORMATS;
}) {
  const mounted = useMounted();

  return (
    <span className="whitespace-nowrap">
      <time dateTime={value}>{mounted ? formatLocal(value, format) : "…"}</time>
      {format === "full" && <ZoneBadge value={value} />}
    </span>
  );
}
