/**
 * Konfigurasi alamat default REST API PHP (Web Admin Vercel + Database Supabase PostGIS).
 * Online 24 jam via HTTPS tanpa perlu menyalakan PC/laptop.
 */
export const DEFAULT_API_BASE_URL = "https://naveats-admin.vercel.app/api";

export function normalizeApiBaseUrl(rawInput: string): string {
  let cleaned = rawInput.trim().replace(/\/+$/, "");
  if (!cleaned) return DEFAULT_API_BASE_URL;
  if (!/^https?:\/\//i.test(cleaned)) {
    cleaned = `https://${cleaned}`;
  }
  if (!cleaned.toLowerCase().endsWith("/api")) {
    cleaned = `${cleaned}/api`;
  }
  return cleaned;
}
