export const SLOT_MS = 30 * 60 * 1000;
export const MIN_PLAYERS = 6;

// Nombres de los jugadores disponibles en cada bloque de 30 minutos
export type SlotPlayers = Record<string, { home: string[]; away: string[] }>;

// Todos los bloques de 30 minutos (en UTC) entre dos fechas
export function listSlots(start: string, end: string) {
  const slots: string[] = [];
  const endTime = new Date(end).getTime();
  let time = Math.ceil(new Date(start).getTime() / SLOT_MS) * SLOT_MS;

  for (; time < endTime; time += SLOT_MS) {
    slots.push(new Date(time).toISOString());
  }
  return slots;
}