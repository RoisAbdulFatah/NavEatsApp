import { PRICING_CONFIG } from "@/config/campus";
import type {
  Coordinate,
  Restaurant,
  RestaurantWithDistance,
  RouteResult,
} from "@/types/models";

const EARTH_RADIUS_KM = 6371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Menghitung jarak garis lurus (straight-line distance) antara dua titik geografis
 * menggunakan rumus Haversine dengan jari-jari bumi R = 6371 km.
 */
export function calculateHaversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const phi1 = toRadians(lat1);
  const phi2 = toRadians(lat2);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((EARTH_RADIUS_KM * c).toFixed(2));
}

/**
 * Mengestimasi jarak rute jalan ketika data OSRM belum diambil / offline.
 */
export function estimateRoadDistanceKm(haversineKm: number): number {
  return Number(
    Math.max(0.2, haversineKm * PRICING_CONFIG.roadDistanceMultiplier).toFixed(2)
  );
}

/**
 * Estimasi durasi pengantaran (menit) termasuk waktu persiapan singkat.
 */
export function estimateDeliveryMinutes(routeDistanceKm: number): number {
  const travelMinutes =
    (routeDistanceKm / PRICING_CONFIG.averageCourierSpeedKmh) * 60;
  return Math.max(6, Math.round(travelMinutes + 5));
}

/**
 * Menghitung ongkos kirim berbasis jarak pengantaran (dibulatkan per Rp 500).
 */
export function calculateDeliveryFee(routeDistanceKm: number): number {
  const raw =
    PRICING_CONFIG.baseDeliveryFee + routeDistanceKm * PRICING_CONFIG.feePerKm;
  return Math.ceil(raw / 500) * 500;
}

/**
 * Skor rekomendasi gabungan jarak terdekat + rating tertinggi (nilai tambah).
 */
export function calculateRecommendationScore(
  distanceKm: number,
  rating: number
): number {
  const distanceScore = Math.max(0, 5 - distanceKm) / 5; // 0..1
  const ratingScore = rating / 5; // 0..1
  return Number((ratingScore * 0.55 + distanceScore * 0.45).toFixed(4));
}

export function enrichRestaurantsWithGIS(
  restaurants: Restaurant[],
  userLocation: Coordinate
): RestaurantWithDistance[] {
  return restaurants
    .map((restaurant) => {
      const distance_km = calculateHaversineKm(
        userLocation.latitude,
        userLocation.longitude,
        restaurant.latitude,
        restaurant.longitude
      );
      const estimated_route_km = estimateRoadDistanceKm(distance_km);
      const estimated_minutes = estimateDeliveryMinutes(estimated_route_km);
      const recommendation_score = calculateRecommendationScore(
        distance_km,
        restaurant.rating
      );

      return {
        ...restaurant,
        distance_km,
        estimated_route_km,
        estimated_minutes,
        recommendation_score,
      };
    })
    .sort((a, b) => a.distance_km - b.distance_km);
}

/**
 * Membuat jalur interpolasi fallback jika perangkat sedang offline / OSRM timeout.
 */
function buildOfflineFallbackRoute(
  origin: Coordinate,
  destination: Coordinate
): RouteResult {
  const steps = 16;
  const coordinates: Coordinate[] = [];

  // Tambah satu titik belokan kecil agar terlihat menyerupai jaringan jalan kota
  const midLat = (origin.latitude + destination.latitude) / 2;
  const midLng = origin.longitude * 0.65 + destination.longitude * 0.35;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const lat =
      inv * inv * origin.latitude +
      2 * inv * t * midLat +
      t * t * destination.latitude;
    const lng =
      inv * inv * origin.longitude +
      2 * inv * t * midLng +
      t * t * destination.longitude;
    coordinates.push({ latitude: lat, longitude: lng });
  }

  const straightKm = calculateHaversineKm(
    origin.latitude,
    origin.longitude,
    destination.latitude,
    destination.longitude
  );
  const routeKm = estimateRoadDistanceKm(straightKm);

  return {
    coordinates,
    distanceKm: routeKm,
    durationMinutes: estimateDeliveryMinutes(routeKm),
    source: "haversine-fallback",
  };
}

/**
 * Mengambil rute jaringan jalan nyata dari layanan OSRM (OpenStreetMap Routing Machine).
 * Secara otomatis jatuh ke fallback offline berbasis Haversine bila koneksi terputus.
 */
export async function fetchOsrmRoute(
  origin: Coordinate,
  destination: Coordinate
): Promise<RouteResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5500);

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}?overview=full&geometries=geojson`;
    const response = await fetch(url, { signal: controller.signal });

    if (!response.ok) {
      throw new Error(`OSRM HTTP ${response.status}`);
    }

    const data = await response.json();
    const route = data?.routes?.[0];
    const rawCoords: [number, number][] | undefined =
      route?.geometry?.coordinates;

    if (!route || !rawCoords || rawCoords.length < 2) {
      throw new Error("OSRM returned empty route");
    }

    const coordinates: Coordinate[] = rawCoords.map(([lng, lat]) => ({
      latitude: lat,
      longitude: lng,
    }));

    const distanceKm = Number((route.distance / 1000).toFixed(2));
    const durationMinutes = Math.max(4, Math.round(route.duration / 60) + 3);

    return {
      coordinates,
      distanceKm,
      durationMinutes,
      source: "osrm",
    };
  } catch {
    return buildOfflineFallbackRoute(origin, destination);
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Menghitung posisi kurir sepanjang polyline rute berdasarkan progres 0..1.
 */
export function interpolateRoutePosition(
  coordinates: Coordinate[],
  progress: number
): Coordinate {
  if (coordinates.length === 0) {
    return { latitude: -6.931046586202731, longitude: 107.61515102494555 };
  }
  const clamped = Math.max(0, Math.min(1, progress));
  if (coordinates.length === 1 || clamped === 0) return coordinates[0];
  if (clamped === 1) return coordinates[coordinates.length - 1];

  const scaled = clamped * (coordinates.length - 1);
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  const start = coordinates[idx];
  const end = coordinates[Math.min(idx + 1, coordinates.length - 1)];

  return {
    latitude: start.latitude + (end.latitude - start.latitude) * frac,
    longitude: start.longitude + (end.longitude - start.longitude) * frac,
  };
}

export function formatRupiah(amount: number): string {
  const formatted = Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `Rp ${formatted}`;
}

export function formatDistance(km: number): string {
  return `${km.toFixed(1)} km`;
}

export function formatCoordinate(lat: number, lng: number): string {
  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}
