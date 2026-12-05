import type { CampusConfig, FoodCategory } from "@/types/models";

/**
 * Titik lokasi utama: Universitas Langlangbuana Bandung
 */
export const DEFAULT_CAMPUS_CONFIG: CampusConfig = {
  name: "Universitas Langlangbuana Bandung",
  address: "Jl. Karapitan No. 116, Bandung",
  latitude: -6.931046586202731,
  longitude: 107.61515102494555,
};

/**
 * Hanya 2 opsi titik koordinat lokasi sesuai kebutuhan:
 * 1. Universitas Langlangbuana Bandung
 * 2. Rumah
 */
export const CAMPUS_PRESETS: CampusConfig[] = [
  DEFAULT_CAMPUS_CONFIG,
  {
    name: "Rumah",
    address: "Area Rumah, Bandung Timur",
    latitude: -6.9246135367473665,
    longitude: 107.74950780776186,
  },
];

export const FOOD_CATEGORIES: FoodCategory[] = [
  "Semua",
  "Nasi & Ayam",
  "Mie & Bakso",
  "Cepat Saji",
  "Kopi & Minuman",
  "Jajanan",
];

export const RADIUS_OPTIONS_KM = [
  { label: "Semua", value: null },
  { label: "1 km", value: 1 },
  { label: "2 km", value: 2 },
  { label: "3 km", value: 3 },
  { label: "5 km", value: 5 },
] as const;

export const PRICING_CONFIG = {
  baseDeliveryFee: 2500,
  feePerKm: 1500,
  serviceFee: 1000,
  averageCourierSpeedKmh: 22,
  roadDistanceMultiplier: 1.25,
} as const;
