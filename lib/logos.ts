export const LOGO_BUCKET = "team-logos";

// Dirección pública del logo, o null si el equipo no tiene
export function logoUrl(path: string | null | undefined) {
  if (!path) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${LOGO_BUCKET}/${path}`;
}

// "Red Tigers" -> "RT"
export function teamInitials(name: string) {
  const words = name.trim().split(/\s+/);
  const letters =
    words.length > 1 ? words[0][0] + words[1][0] : name.trim().slice(0, 2);
  return letters.toUpperCase();
}