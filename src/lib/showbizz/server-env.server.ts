/**
 * Server-only environment and image URL validation helpers.
 * Vercel Blob stores full HTTPS URLs directly in `vehicle_image.storage_key`.
 */
export function isValidHttpsImageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    if (url.username || url.password) return false;
    return true;
  } catch {
    return false;
  }
}

export function publicImageUrl(storageKey: string): string | null {
  const trimmed = storageKey.trim();
  if (!trimmed || !trimmed.startsWith("https://")) return null;
  return isValidHttpsImageUrl(trimmed) ? trimmed : null;
}
