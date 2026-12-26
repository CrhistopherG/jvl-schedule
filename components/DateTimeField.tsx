"use client";

import { useState } from "react";
import { ZoneBadge } from "./LocalTime";
import { useMounted } from "@/lib/useMounted";

const pad = (number: number) => String(number).padStart(2, "0");

const TIMES = Array.from(
  { length: 48 },
  (_, index) => `${pad(Math.floor(index / 2))}:${index % 2 ? "30" : "00"}`,
);

// Separa una fecha UTC en día y hora locales
function toLocalParts(value: string) {
  const date = new Date(value);
  return {
    day: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };
}

export default function DateTimeField({
  name,
  label,
  defaultValue,
}: {
  name: string;
  label: string;
  defaultValue?: string | null;
}) {
  const mounted = useMounted();
  const [editedDay, setDay] = useState<string>();
  const [editedTime, setTime] = useState<string>();

  const initial =
    mounted && defaultValue ? toLocalParts(defaultValue) : { day: "", time: "" };
  const day = editedDay ?? initial.day;
  const time = editedTime ?? initial.time;
  const utc = day && time ? new Date(`${day}T${time}`).toISOString() : "";

  return (
    <div className="label">
      <span>
        {label}
        <ZoneBadge value={utc || undefined} />
      </span>
      <div className="flex gap-2">
        <input
          type="date"
          aria-label={`${label}: day`}
          required
          value={day}
          onChange={(event) => setDay(event.target.value)}
          className="input min-w-0 flex-1"
        />
        <select
          aria-label={`${label}: time`}
          required
          value={time}
          onChange={(event) => setTime(event.target.value)}
          className="input w-28"
        >
          <option value="" disabled>
            --:--
          </option>
          {TIMES.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>
      <input type="hidden" name={name} value={utc} />
    </div>
  );
}