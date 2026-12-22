/**
 * Konfigurasi alamat default REST API PHP (Web Admin & Database MySQL terpusat).
 * Saat presentasi di jaringan/laptop lain, alamat ini dapat diubah langsung
 * dari tombol "Server API" di halaman Login atau Profil tanpa rebuild aplikasi.
 */
export const DEFAULT_API_BASE_URL = "http://192.168.1.2:8000/api";

export function normalizeApiBaseUrl(rawInput: string): string {
  let cleaned = rawInput.trim().replace(/\/+$/, "");
  if (!cleaned) return DEFAULT_API_BASE_URL;
  if (!/^https?:\/\//i.test(cleaned)) {
    cleaned = `http://${cleaned}`;
  }
  if (!cleaned.toLowerCase().endsWith("/api")) {
    cleaned = `${cleaned}/api`;
  }
  return cleaned;
}
