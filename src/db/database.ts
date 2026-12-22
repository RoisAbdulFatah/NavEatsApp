import * as SQLite from "expo-sqlite";

import { DEFAULT_API_BASE_URL, normalizeApiBaseUrl } from "@/config/api";
import { DEFAULT_CAMPUS_CONFIG, PRICING_CONFIG } from "@/config/campus";
import type {
  CampusConfig,
  CartItem,
  DeliveryLocation,
  Food,
  GisStatistics,
  OrderStatus,
  OrderWithRelations,
  PaymentMethod,
  Restaurant,
  User,
} from "@/types/models";

const LOCAL_PREFS_DB = "naveats_client_prefs.db";
let prefsDbPromise: Promise<SQLite.SQLiteDatabase> | null = null;
let prefsInitPromise: Promise<void> | null = null;
let cachedApiBaseUrl: string | null = null;

async function getPrefsDb(): Promise<SQLite.SQLiteDatabase> {
  if (!prefsDbPromise) {
    prefsDbPromise = SQLite.openDatabaseAsync(LOCAL_PREFS_DB);
  }
  return prefsDbPromise;
}

export async function initializeDatabase(): Promise<void> {
  if (!prefsInitPromise) {
    prefsInitPromise = (async () => {
      const db = await getPrefsDb();
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS App_Settings (
          setting_key TEXT PRIMARY KEY,
          setting_value TEXT NOT NULL
        );
      `);
      const row = await db.getFirstAsync<{ setting_value: string }>(
        "SELECT setting_value FROM App_Settings WHERE setting_key = ?",
        ["api_base_url"]
      );
      if (
        !row?.setting_value ||
        row.setting_value.includes("192.168.1.2:8000")
      ) {
        cachedApiBaseUrl = DEFAULT_API_BASE_URL;
        await db.runAsync(
          "INSERT OR REPLACE INTO App_Settings (setting_key, setting_value) VALUES (?, ?)",
          ["api_base_url", DEFAULT_API_BASE_URL]
        );
      } else {
        cachedApiBaseUrl = row.setting_value;
      }
    })();
  }
  return prefsInitPromise;
}

async function getSetting(key: string): Promise<string | null> {
  await initializeDatabase();
  const db = await getPrefsDb();
  const row = await db.getFirstAsync<{ setting_value: string }>(
    "SELECT setting_value FROM App_Settings WHERE setting_key = ?",
    [key]
  );
  return row?.setting_value ?? null;
}

async function setSetting(key: string, value: string): Promise<void> {
  await initializeDatabase();
  const db = await getPrefsDb();
  await db.runAsync(
    "INSERT OR REPLACE INTO App_Settings (setting_key, setting_value) VALUES (?, ?)",
    [key, value]
  );
}

async function deleteSetting(key: string): Promise<void> {
  await initializeDatabase();
  const db = await getPrefsDb();
  await db.runAsync("DELETE FROM App_Settings WHERE setting_key = ?", [key]);
}

// ============================================================================
// SERVER API URL CONFIG & HTTP HELPER
// ============================================================================

export async function getApiBaseUrl(): Promise<string> {
  if (cachedApiBaseUrl) return cachedApiBaseUrl;
  const saved = await getSetting("api_base_url");
  cachedApiBaseUrl = saved ? normalizeApiBaseUrl(saved) : DEFAULT_API_BASE_URL;
  return cachedApiBaseUrl;
}

export async function saveApiBaseUrl(rawUrl: string): Promise<string> {
  const normalized = normalizeApiBaseUrl(rawUrl);
  cachedApiBaseUrl = normalized;
  await setSetting("api_base_url", normalized);
  return normalized;
}

interface ApiResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  status?: number;
}

async function apiRequest<T>(
  endpoint: string,
  options?: {
    method?: "GET" | "POST";
    body?: Record<string, unknown>;
    overrideBaseUrl?: string;
    timeoutMs?: number;
  }
): Promise<ApiResult<T>> {
  const baseUrl = options?.overrideBaseUrl
    ? normalizeApiBaseUrl(options.overrideBaseUrl)
    : await getApiBaseUrl();

  const url = `${baseUrl}${endpoint}`;
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    options?.timeoutMs ?? 7000
  );

  try {
    const response = await fetch(url, {
      method: options?.method ?? "GET",
      headers: {
        Accept: "application/json",
        ...(options?.body ? { "Content-Type": "application/json" } : {}),
      },
      body: options?.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const json = (await response.json().catch(() => null)) as
      | (T & { ok?: boolean; error?: string })
      | null;

    if (!response.ok || !json || json.ok === false) {
      return {
        ok: false,
        status: response.status,
        error:
          json?.error ??
          `Server merespons status ${response.status}. Periksa backend PHP/MySQL.`,
      };
    }

    return { ok: true, data: json, status: response.status };
  } catch {
    return {
      ok: false,
      error: `Tidak dapat terhubung ke server PHP (${baseUrl}). Pastikan server PHP & MySQL aktif dan HP berada di jaringan yang sama.`,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function testApiConnection(overrideUrl?: string): Promise<{
  ok: boolean;
  message: string;
}> {
  const res = await apiRequest<{
    database?: string;
    restaurants?: number;
    orders?: number;
  }>("/health.php", {
    overrideBaseUrl: overrideUrl,
    timeoutMs: 5000,
  });

  if (res.ok && res.data) {
    return {
      ok: true,
      message: `Terhubung ke Supabase PostGIS (${res.data.database ?? "postgres"}) • ${res.data.restaurants ?? 0} toko, ${res.data.orders ?? 0} pesanan.`,
    };
  }
  return {
    ok: false,
    message: res.error ?? "Gagal terhubung ke server PHP.",
  };
}

// ============================================================================
// AUTH & SESSION (PHP MYSQL + LOCAL SESSION STORAGE)
// ============================================================================

export async function loginUser(
  email: string,
  password: string
): Promise<{ user?: User; error?: string }> {
  const res = await apiRequest<{ user: User }>("/auth.php", {
    method: "POST",
    body: {
      action: "login",
      email: email.trim(),
      password,
    },
  });

  if (res.ok && res.data?.user) {
    await setSetting("session_user", JSON.stringify(res.data.user));
    return { user: res.data.user };
  }
  return { error: res.error ?? "Gagal masuk ke akun." };
}

export async function registerUser(params: {
  nama: string;
  email: string;
  password: string;
}): Promise<{ user?: User; error?: string }> {
  const res = await apiRequest<{ user: User }>("/auth.php", {
    method: "POST",
    body: {
      action: "register",
      nama: params.nama.trim(),
      email: params.email.trim(),
      password: params.password,
    },
  });

  if (res.ok && res.data?.user) {
    await setSetting("session_user", JSON.stringify(res.data.user));
    return { user: res.data.user };
  }
  return { error: res.error ?? "Gagal membuat akun baru." };
}

export async function clearSession(): Promise<void> {
  await deleteSetting("session_user");
}

export async function getCurrentSessionUser(): Promise<User | null> {
  const raw = await getSetting("session_user");
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as User;
    // Pastikan akun Admin tidak dapat bertahan di sesi mobile
    if (parsed.role === "Admin Demo") {
      await clearSession();
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

// ============================================================================
// CAMPUS COORDINATE SETTINGS (LOKAL: UNLA BANDUNG & RUMAH)
// ============================================================================

export async function getCampusConfig(): Promise<CampusConfig> {
  const raw = await getSetting("campus_config");
  if (!raw) return DEFAULT_CAMPUS_CONFIG;
  try {
    return JSON.parse(raw) as CampusConfig;
  } catch {
    return DEFAULT_CAMPUS_CONFIG;
  }
}

export async function saveCampusConfig(config: CampusConfig): Promise<void> {
  await setSetting("campus_config", JSON.stringify(config));
}

// ============================================================================
// RESTAURANTS & FOODS (SYNCED WITH MYSQL VIA PHP API + LOCAL FALLBACK CACHE)
// ============================================================================

export async function getAllRestaurants(): Promise<{
  restaurants: Restaurant[];
  fromServer: boolean;
}> {
  const res = await apiRequest<{ restaurants: Restaurant[] }>(
    "/restaurants.php"
  );
  if (res.ok && res.data?.restaurants) {
    await setSetting(
      "cached_restaurants",
      JSON.stringify(res.data.restaurants)
    );
    return { restaurants: res.data.restaurants, fromServer: true };
  }

  // Fallback offline jika server sedang tidak terjangkau
  const cached = await getSetting("cached_restaurants");
  if (cached) {
    try {
      return {
        restaurants: JSON.parse(cached) as Restaurant[],
        fromServer: false,
      };
    } catch {
      return { restaurants: [], fromServer: false };
    }
  }
  return { restaurants: [], fromServer: false };
}

export async function getFoodsByRestaurant(
  restaurantId: number
): Promise<Food[]> {
  const res = await apiRequest<{ foods: Food[] }>(
    `/foods.php?restaurant_id=${encodeURIComponent(String(restaurantId))}`
  );
  if (res.ok && res.data?.foods) {
    await setSetting(
      `cached_foods_${restaurantId}`,
      JSON.stringify(res.data.foods)
    );
    return res.data.foods;
  }

  const cached = await getSetting(`cached_foods_${restaurantId}`);
  if (cached) {
    try {
      return JSON.parse(cached) as Food[];
    } catch {
      return [];
    }
  }
  return [];
}

export async function searchRestaurantIdsByFoodQuery(
  query: string
): Promise<number[]> {
  const res = await apiRequest<{ restaurant_ids: number[] }>(
    `/restaurants.php?q=${encodeURIComponent(query.trim())}`
  );
  if (res.ok && res.data?.restaurant_ids) {
    return res.data.restaurant_ids;
  }
  return [];
}

// ============================================================================
// ORDERS & LIVE TRACKING (SYNCED WITH MYSQL & WEB ADMIN PHP)
// ============================================================================

export async function createOrder(params: {
  userId: number;
  restaurantId: number;
  items: CartItem[];
  alamatPengiriman: string;
  tujuanLat: number;
  tujuanLng: number;
  jarakKm: number;
  ongkir: number;
  metodeBayar: PaymentMethod;
  catatan: string;
}): Promise<{ orderId?: number; error?: string }> {
  const res = await apiRequest<{ order_id: number }>("/orders.php", {
    method: "POST",
    body: {
      user_id: params.userId,
      restaurant_id: params.restaurantId,
      items: params.items.map((item) => ({
        food_id: item.food.food_id,
        jumlah: item.quantity,
      })),
      alamat_pengiriman: params.alamatPengiriman,
      tujuan_lat: params.tujuanLat,
      tujuan_lng: params.tujuanLng,
      jarak_km: params.jarakKm,
      ongkir: params.ongkir,
      biaya_layanan: PRICING_CONFIG.serviceFee,
      metode_bayar: params.metodeBayar,
      catatan: params.catatan.trim(),
    },
  });

  if (res.ok && res.data?.order_id) {
    return { orderId: res.data.order_id };
  }
  return { error: res.error ?? "Gagal mengirim pesanan ke server." };
}

export async function getOrdersByUser(
  userId: number
): Promise<OrderWithRelations[]> {
  const res = await apiRequest<{ orders: OrderWithRelations[] }>(
    `/orders.php?user_id=${encodeURIComponent(String(userId))}`
  );
  if (res.ok && res.data?.orders) {
    return res.data.orders;
  }
  return [];
}

export async function getOrderWithDetails(
  orderId: number
): Promise<OrderWithRelations | null> {
  const res = await apiRequest<{ order: OrderWithRelations }>(
    `/orders.php?order_id=${encodeURIComponent(String(orderId))}`
  );
  if (res.ok && res.data?.order) {
    return res.data.order;
  }
  return null;
}

export async function updateOrderStatus(
  orderId: number,
  status: OrderStatus
): Promise<void> {
  await apiRequest("/order_tracking.php", {
    method: "POST",
    body: {
      action: "status",
      order_id: orderId,
      status,
    },
  });
}

export async function recordDeliveryLocation(
  orderId: number,
  latitude: number,
  longitude: number
): Promise<void> {
  await apiRequest("/order_tracking.php", {
    method: "POST",
    body: {
      action: "location",
      order_id: orderId,
      latitude,
      longitude,
    },
  });
}

export async function getDeliveryLocations(
  orderId: number
): Promise<DeliveryLocation[]> {
  const res = await apiRequest<{ locations: DeliveryLocation[] }>(
    `/order_tracking.php?order_id=${encodeURIComponent(String(orderId))}`
  );
  if (res.ok && res.data?.locations) {
    return res.data.locations;
  }
  return [];
}

// ============================================================================
// GIS STATISTICS (LIVE FROM MYSQL)
// ============================================================================

export async function getGisStatistics(
  userLat: number,
  userLng: number,
  userId?: number
): Promise<GisStatistics> {
  const params = new URLSearchParams({
    lat: String(userLat),
    lng: String(userLng),
  });
  if (userId) {
    params.set("user_id", String(userId));
  }

  const res = await apiRequest<{ stats: GisStatistics }>(
    `/stats.php?${params.toString()}`
  );

  if (res.ok && res.data?.stats) {
    return res.data.stats;
  }

  return {
    totalRestaurants: 0,
    totalFoods: 0,
    totalTransactions: 0,
    averageDistanceKm: 0,
    categoryDistribution: [],
  };
}
