export const SLOT_MS = 30 * 60 * 1000;
export const MIN_PLAYERS = 6;

const FIRST_HOUR = 15;
const LAST_HOUR = 2;

const mexicoHour = new Intl.DateTimeFormat("en", {
  timeZone: "America/Mexico_City",
  hour: "numeric",
  hourCycle: "h23",
});

function isPlayingHour(time: number) {
  const hour = Number(mexicoHour.format(time));
  return hour >= FIRST_HOUR || hour < LAST_HOUR;
}

export type SlotPlayers = Record<string, { home: string[]; away: string[] }>;

export function listSlots(start: string, end: string) {
  const slots: string[] = [];
  const endTime = new Date(end).getTime();
  let time = Math.ceil(new Date(start).getTime() / SLOT_MS) * SLOT_MS;

  for (; time < endTime; time += SLOT_MS) {
    if (isPlayingHour(time)) slots.push(new Date(time).toISOString());
  }
  return slots;
}

export type Suggestion = { slot: string; home: number; away: number };

export function findValidSlots(players: SlotPlayers, now: number) {
  return Object.entries(players)
    .map(([slot, names]): Suggestion => ({
      slot,
      home: names.home.length,
      away: names.away.length,
    }))
    .filter(
      ({ slot, home, away }) =>
        home >= MIN_PLAYERS &&
        away >= MIN_PLAYERS &&
        new Date(slot).getTime() >= now,
    )
    .sort(
      (a, b) =>
        Math.min(b.home, b.away) - Math.min(a.home, a.away) ||
        b.home + b.away - (a.home + a.away) ||
        a.slot.localeCompare(b.slot),
    );
}

export function pickSuggestions(valid: Suggestion[]) {
  const picked: Suggestion[] = [];
  for (const option of valid) {
    const time = new Date(option.slot).getTime();
    const isFar = picked.every(
      (other) => Math.abs(new Date(other.slot).getTime() - time) >= 2 * SLOT_MS,
    );
    if (isFar) picked.push(option);
    if (picked.length === 3) break;
  }
  return picked;
}