import * as Crypto from "expo-crypto";
import * as SQLite from "expo-sqlite";

import { DEFAULT_CAMPUS_CONFIG, PRICING_CONFIG } from "@/config/campus";
import { CREATE_TABLES_SQL, DROP_TABLES_SQL } from "@/db/schema";
import {
  SEED_COURIERS,
  SEED_FOODS,
  SEED_ORDERS,
  SEED_RESTAURANTS,
  SEED_USERS,
} from "@/db/seed";
import type {
  CampusConfig,
  CartItem,
  CategoryDistribution,
  Courier,
  DeliveryLocation,
  Food,
  GisStatistics,
  OrderDetailWithFood,
  OrderStatus,
  OrderWithRelations,
  PaymentMethod,
  Restaurant,
  User,
  UserRole,
} from "@/types/models";
import { calculateHaversineKm } from "@/utils/gis";

const DB_NAME = "naveats_bandung_v2.db";
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;
let initPromise: Promise<void> | null = null;

async function hashPassword(rawPassword: string): Promise<string> {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `naveats_salt_${rawPassword}`
  );
}

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME);
  }
  return dbPromise;
}

async function seedIfEmpty(db: SQLite.SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) as count FROM Restaurants"
  );
  if (row && row.count > 0) {
    return;
  }

  const nowIso = new Date().toISOString();

  // 1. Seed Users
  const userIdsByEmail = new Map<string, number>();
  for (const user of SEED_USERS) {
    const hash = await hashPassword(user.password);
    const res = await db.runAsync(
      "INSERT INTO Users (nama, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)",
      [user.nama, user.email.toLowerCase(), hash, user.role, nowIso]
    );
    userIdsByEmail.set(user.email.toLowerCase(), res.lastInsertRowId);
  }

  // 2. Seed Restaurants (12 titik spasial)
  const restaurantIds: number[] = [];
  for (const r of SEED_RESTAURANTS) {
    const res = await db.runAsync(
      `INSERT INTO Restaurants
        (nama, kategori, alamat, rating, jam_buka, foto_url, latitude, longitude)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        r.nama,
        r.kategori,
        r.alamat,
        r.rating,
        r.jam_buka,
        r.foto_url,
        r.latitude,
        r.longitude,
      ]
    );
    restaurantIds.push(res.lastInsertRowId);
  }

  // 3. Seed Foods (32 menu makanan)
  const foodByName = new Map<string, { id: number; harga: number }>();
  for (const f of SEED_FOODS) {
    const restaurantId = restaurantIds[f.restaurant_index - 1];
    const res = await db.runAsync(
      `INSERT INTO Foods
        (restaurant_id, nama_makanan, deskripsi, kategori, harga, foto_url, is_available)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        restaurantId,
        f.nama_makanan,
        f.deskripsi,
        f.kategori,
        f.harga,
        f.foto_url,
        f.is_available,
      ]
    );
    foodByName.set(f.nama_makanan, { id: res.lastInsertRowId, harga: f.harga });
  }

  // 4. Seed Couriers (4 kurir)
  const courierIds: number[] = [];
  for (const c of SEED_COURIERS) {
    const res = await db.runAsync(
      `INSERT INTO Couriers
        (nama, nomor_telepon, plat_kendaraan, rating, foto_url)
       VALUES (?, ?, ?, ?, ?)`,
      [c.nama, c.nomor_telepon, c.plat_kendaraan, c.rating, c.foto_url]
    );
    courierIds.push(res.lastInsertRowId);
  }

  // 5. Seed Demo Orders & Delivery_Locations
  for (const o of SEED_ORDERS) {
    const userId = userIdsByEmail.get(o.user_email.toLowerCase()) ?? 1;
    const restaurantId = restaurantIds[o.restaurant_index - 1];
    const courierId = courierIds[o.courier_index - 1];
    const seedResto = SEED_RESTAURANTS[o.restaurant_index - 1];

    let subtotal = 0;
    for (const item of o.items) {
      const f = foodByName.get(item.food_name);
      if (f) subtotal += f.harga * item.jumlah;
    }
    const total = subtotal + o.ongkir + o.biaya_layanan;

    const orderRes = await db.runAsync(
      `INSERT INTO Orders
        (order_code, user_id, restaurant_id, courier_id, tanggal, alamat_pengiriman,
         tujuan_lat, tujuan_lng, jarak_km, ongkir, biaya_layanan, total, metode_bayar, status, catatan)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        o.order_code,
        userId,
        restaurantId,
        courierId,
        o.tanggal,
        o.alamat_pengiriman,
        o.tujuan_lat,
        o.tujuan_lng,
        o.jarak_km,
        o.ongkir,
        o.biaya_layanan,
        total,
        o.metode_bayar,
        o.status,
        o.catatan,
      ]
    );
    const orderId = orderRes.lastInsertRowId;

    for (const item of o.items) {
      const f = foodByName.get(item.food_name);
      if (!f) continue;
      await db.runAsync(
        `INSERT INTO Order_Details (order_id, food_id, jumlah, harga)
         VALUES (?, ?, ?, ?)`,
        [orderId, f.id, item.jumlah, f.harga]
      );
    }

    // Rekam titik posisi awal kurir di Delivery_Locations
    const midLat = (seedResto.latitude + o.tujuan_lat) / 2;
    const midLng = (seedResto.longitude + o.tujuan_lng) / 2;
    await db.runAsync(
      `INSERT INTO Delivery_Locations (order_id, latitude, longitude, timestamp)
       VALUES (?, ?, ?, ?)`,
      [orderId, midLat, midLng, o.tanggal]
    );
  }

  // 6. Seed Default Campus Config
  await db.runAsync(
    `INSERT OR REPLACE INTO App_Settings (setting_key, setting_value)
     VALUES (?, ?)`,
    ["campus_config", JSON.stringify(DEFAULT_CAMPUS_CONFIG)]
  );
}

export async function initializeDatabase(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      const db = await getDatabase();
      await db.execAsync(CREATE_TABLES_SQL);
      await seedIfEmpty(db);
    })();
  }
  return initPromise;
}

export async function resetDemoDatabase(): Promise<void> {
  const db = await getDatabase();
  await db.execAsync(DROP_TABLES_SQL);
  await db.execAsync(CREATE_TABLES_SQL);
  await seedIfEmpty(db);
}

// ============================================================================
// AUTH & SESSION REPOSITORY
// ============================================================================

export async function loginUser(
  email: string,
  password: string
): Promise<User | null> {
  await initializeDatabase();
  const db = await getDatabase();
  const hash = await hashPassword(password);
  const user = await db.getFirstAsync<User>(
    "SELECT * FROM Users WHERE LOWER(email) = LOWER(?) AND password_hash = ?",
    [email.trim(), hash]
  );
  if (user) {
    await saveSessionUserId(user.user_id);
  }
  return user ?? null;
}

export async function loginDemoAccount(): Promise<User | null> {
  return loginUser("mahasiswa@unla.ac.id", "kampus2026");
}

export async function loginAdminDemoAccount(): Promise<User | null> {
  return loginUser("admin@unla.ac.id", "admin2026");
}

export async function registerUser(params: {
  nama: string;
  email: string;
  password: string;
  role: UserRole;
}): Promise<{ user?: User; error?: string }> {
  await initializeDatabase();
  const db = await getDatabase();
  const normalizedEmail = params.email.trim().toLowerCase();

  const existing = await db.getFirstAsync<{ user_id: number }>(
    "SELECT user_id FROM Users WHERE LOWER(email) = ?",
    [normalizedEmail]
  );
  if (existing) {
    return { error: "Email sudah terdaftar. Silakan masuk atau gunakan email lain." };
  }

  const hash = await hashPassword(params.password);
  const createdAt = new Date().toISOString();
  const res = await db.runAsync(
    "INSERT INTO Users (nama, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)",
    [params.nama.trim(), normalizedEmail, hash, params.role, createdAt]
  );

  const created = await db.getFirstAsync<User>(
    "SELECT * FROM Users WHERE user_id = ?",
    [res.lastInsertRowId]
  );
  if (created) {
    await saveSessionUserId(created.user_id);
    return { user: created };
  }
  return { error: "Gagal membuat akun baru." };
}

export async function saveSessionUserId(userId: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    "INSERT OR REPLACE INTO App_Settings (setting_key, setting_value) VALUES (?, ?)",
    ["session_user_id", String(userId)]
  );
}

export async function clearSession(): Promise<void> {
  const db = await getDatabase();
  await db.runAsync("DELETE FROM App_Settings WHERE setting_key = ?", [
    "session_user_id",
  ]);
}

export async function getCurrentSessionUser(): Promise<User | null> {
  await initializeDatabase();
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ setting_value: string }>(
    "SELECT setting_value FROM App_Settings WHERE setting_key = ?",
    ["session_user_id"]
  );
  if (!row) return null;
  const user = await db.getFirstAsync<User>(
    "SELECT * FROM Users WHERE user_id = ?",
    [Number(row.setting_value)]
  );
  return user ?? null;
}

// ============================================================================
// CAMPUS COORDINATE SETTINGS
// ============================================================================

export async function getCampusConfig(): Promise<CampusConfig> {
  await initializeDatabase();
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ setting_value: string }>(
    "SELECT setting_value FROM App_Settings WHERE setting_key = ?",
    ["campus_config"]
  );
  if (!row) return DEFAULT_CAMPUS_CONFIG;
  try {
    return JSON.parse(row.setting_value) as CampusConfig;
  } catch {
    return DEFAULT_CAMPUS_CONFIG;
  }
}

export async function saveCampusConfig(config: CampusConfig): Promise<void> {
  await initializeDatabase();
  const db = await getDatabase();
  await db.runAsync(
    "INSERT OR REPLACE INTO App_Settings (setting_key, setting_value) VALUES (?, ?)",
    ["campus_config", JSON.stringify(config)]
  );
}

// ============================================================================
// RESTAURANTS & FOODS REPOSITORY
// ============================================================================

export async function getAllRestaurants(): Promise<Restaurant[]> {
  await initializeDatabase();
  const db = await getDatabase();
  return db.getAllAsync<Restaurant>(
    "SELECT * FROM Restaurants ORDER BY rating DESC, nama ASC"
  );
}

export async function getRestaurantById(
  restaurantId: number
): Promise<Restaurant | null> {
  await initializeDatabase();
  const db = await getDatabase();
  const row = await db.getFirstAsync<Restaurant>(
    "SELECT * FROM Restaurants WHERE restaurant_id = ?",
    [restaurantId]
  );
  return row ?? null;
}

export async function getFoodsByRestaurant(
  restaurantId: number
): Promise<Food[]> {
  await initializeDatabase();
  const db = await getDatabase();
  return db.getAllAsync<Food>(
    "SELECT * FROM Foods WHERE restaurant_id = ? AND is_available = 1 ORDER BY food_id ASC",
    [restaurantId]
  );
}

export async function searchRestaurantIdsByFoodQuery(
  query: string
): Promise<number[]> {
  await initializeDatabase();
  const db = await getDatabase();
  const pattern = `%${query.trim().toLowerCase()}%`;
  const rows = await db.getAllAsync<{ restaurant_id: number }>(
    `SELECT DISTINCT r.restaurant_id
     FROM Restaurants r
     LEFT JOIN Foods f ON f.restaurant_id = r.restaurant_id
     WHERE LOWER(r.nama) LIKE ?
        OR LOWER(r.kategori) LIKE ?
        OR LOWER(r.alamat) LIKE ?
        OR LOWER(f.nama_makanan) LIKE ?`,
    [pattern, pattern, pattern, pattern]
  );
  return rows.map((r) => r.restaurant_id);
}

// ============================================================================
// ORDERS & DELIVERY TRACKING REPOSITORY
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
}): Promise<number> {
  await initializeDatabase();
  const db = await getDatabase();

  const couriers = await db.getAllAsync<Courier>("SELECT * FROM Couriers");
  const chosenCourier =
    couriers[Math.floor(Math.random() * couriers.length)] ?? couriers[0];

  const restaurant = await getRestaurantById(params.restaurantId);
  const subtotal = params.items.reduce(
    (sum, item) => sum + item.food.harga * item.quantity,
    0
  );
  const biayaLayanan = PRICING_CONFIG.serviceFee;
  const total = subtotal + params.ongkir + biayaLayanan;

  const randomCode = Math.floor(1050 + Math.random() * 8900);
  const orderCode = `NV-${randomCode}`;
  const tanggal = new Date().toISOString();

  const res = await db.runAsync(
    `INSERT INTO Orders
      (order_code, user_id, restaurant_id, courier_id, tanggal, alamat_pengiriman,
       tujuan_lat, tujuan_lng, jarak_km, ongkir, biaya_layanan, total, metode_bayar, status, catatan)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      orderCode,
      params.userId,
      params.restaurantId,
      chosenCourier.courier_id,
      tanggal,
      params.alamatPengiriman,
      params.tujuanLat,
      params.tujuanLng,
      params.jarakKm,
      params.ongkir,
      biayaLayanan,
      total,
      params.metodeBayar,
      "Dikonfirmasi",
      params.catatan.trim(),
    ]
  );

  const orderId = res.lastInsertRowId;

  for (const item of params.items) {
    await db.runAsync(
      `INSERT INTO Order_Details (order_id, food_id, jumlah, harga)
       VALUES (?, ?, ?, ?)`,
      [orderId, item.food.food_id, item.quantity, item.food.harga]
    );
  }

  // Simpan posisi awal kurir di lokasi restoran
  if (restaurant) {
    await db.runAsync(
      `INSERT INTO Delivery_Locations (order_id, latitude, longitude, timestamp)
       VALUES (?, ?, ?, ?)`,
      [orderId, restaurant.latitude, restaurant.longitude, tanggal]
    );
  }

  return orderId;
}

export async function getOrdersByUser(
  userId: number
): Promise<OrderWithRelations[]> {
  await initializeDatabase();
  const db = await getDatabase();
  return db.getAllAsync<OrderWithRelations>(
    `SELECT
      o.*,
      r.nama AS restaurant_name,
      r.alamat AS restaurant_address,
      r.latitude AS restaurant_lat,
      r.longitude AS restaurant_lng,
      r.foto_url AS restaurant_photo,
      c.nama AS courier_name,
      c.nomor_telepon AS courier_phone,
      c.plat_kendaraan AS courier_plate,
      c.rating AS courier_rating,
      c.foto_url AS courier_photo,
      COALESCE((SELECT SUM(od.jumlah) FROM Order_Details od WHERE od.order_id = o.order_id), 0) AS item_count
     FROM Orders o
     JOIN Restaurants r ON r.restaurant_id = o.restaurant_id
     JOIN Couriers c ON c.courier_id = o.courier_id
     WHERE o.user_id = ?
     ORDER BY o.order_id DESC`,
    [userId]
  );
}

export async function getOrderWithDetails(
  orderId: number
): Promise<OrderWithRelations | null> {
  await initializeDatabase();
  const db = await getDatabase();
  const order = await db.getFirstAsync<OrderWithRelations>(
    `SELECT
      o.*,
      r.nama AS restaurant_name,
      r.alamat AS restaurant_address,
      r.latitude AS restaurant_lat,
      r.longitude AS restaurant_lng,
      r.foto_url AS restaurant_photo,
      c.nama AS courier_name,
      c.nomor_telepon AS courier_phone,
      c.plat_kendaraan AS courier_plate,
      c.rating AS courier_rating,
      c.foto_url AS courier_photo,
      COALESCE((SELECT SUM(od.jumlah) FROM Order_Details od WHERE od.order_id = o.order_id), 0) AS item_count
     FROM Orders o
     JOIN Restaurants r ON r.restaurant_id = o.restaurant_id
     JOIN Couriers c ON c.courier_id = o.courier_id
     WHERE o.order_id = ?`,
    [orderId]
  );

  if (!order) return null;

  const items = await db.getAllAsync<OrderDetailWithFood>(
    `SELECT od.*, f.nama_makanan, f.foto_url
     FROM Order_Details od
     JOIN Foods f ON f.food_id = od.food_id
     WHERE od.order_id = ?`,
    [orderId]
  );

  return { ...order, items };
}

export async function updateOrderStatus(
  orderId: number,
  status: OrderStatus
): Promise<void> {
  await initializeDatabase();
  const db = await getDatabase();
  await db.runAsync("UPDATE Orders SET status = ? WHERE order_id = ?", [
    status,
    orderId,
  ]);
}

export async function recordDeliveryLocation(
  orderId: number,
  latitude: number,
  longitude: number
): Promise<void> {
  await initializeDatabase();
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO Delivery_Locations (order_id, latitude, longitude, timestamp)
     VALUES (?, ?, ?, ?)`,
    [orderId, latitude, longitude, new Date().toISOString()]
  );
}

export async function getDeliveryLocations(
  orderId: number
): Promise<DeliveryLocation[]> {
  await initializeDatabase();
  const db = await getDatabase();
  return db.getAllAsync<DeliveryLocation>(
    "SELECT * FROM Delivery_Locations WHERE order_id = ? ORDER BY delivery_id ASC",
    [orderId]
  );
}

// ============================================================================
// GIS STATISTICS REPOSITORY (NILAI PLUS)
// ============================================================================

export async function getGisStatistics(
  userLat: number,
  userLng: number,
  userId?: number
): Promise<GisStatistics> {
  await initializeDatabase();
  const db = await getDatabase();

  const restaurants = await getAllRestaurants();
  const foodCountRow = await db.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) as count FROM Foods"
  );
  const txCountRow = userId
    ? await db.getFirstAsync<{ count: number }>(
        "SELECT COUNT(*) as count FROM Orders WHERE user_id = ?",
        [userId]
      )
    : await db.getFirstAsync<{ count: number }>(
        "SELECT COUNT(*) as count FROM Orders"
      );

  const categoryRows = await db.getAllAsync<CategoryDistribution>(
    `SELECT kategori, COUNT(*) as count
     FROM Restaurants
     GROUP BY kategori
     ORDER BY count DESC, kategori ASC`
  );

  const totalDist = restaurants.reduce(
    (sum, r) =>
      sum + calculateHaversineKm(userLat, userLng, r.latitude, r.longitude),
    0
  );
  const averageDistanceKm =
    restaurants.length > 0
      ? Number((totalDist / restaurants.length).toFixed(1))
      : 0;

  return {
    totalRestaurants: restaurants.length,
    totalFoods: foodCountRow?.count ?? 0,
    totalTransactions: txCountRow?.count ?? 0,
    averageDistanceKm,
    categoryDistribution: categoryRows,
  };
}

// ============================================================================
// ADMIN GIS MANAGEMENT REPOSITORY (CRUD RESTORAN, MENU, PESANAN GLOBAL)
// ============================================================================

export interface AdminOrderRow extends OrderWithRelations {
  customer_name: string;
  customer_email: string;
}

export interface AdminDashboardSummary {
  totalRestaurants: number;
  totalFoods: number;
  totalOrders: number;
  activeOrders: number;
  totalRevenue: number;
  totalUsers: number;
}

const DEFAULT_CATEGORY_IMAGES: Record<string, string> = {
  "Nasi & Ayam":
    "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=640&q=80",
  "Mie & Bakso":
    "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=640&q=80",
  "Cepat Saji":
    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=640&q=80",
  "Kopi & Minuman":
    "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=640&q=80",
  Jajanan:
    "https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=640&q=80",
};

export async function getAdminDashboardSummary(): Promise<AdminDashboardSummary> {
  await initializeDatabase();
  const db = await getDatabase();

  const [restoRow, foodRow, orderRow, activeRow, revRow, userRow] =
    await Promise.all([
      db.getFirstAsync<{ c: number }>("SELECT COUNT(*) AS c FROM Restaurants"),
      db.getFirstAsync<{ c: number }>("SELECT COUNT(*) AS c FROM Foods"),
      db.getFirstAsync<{ c: number }>("SELECT COUNT(*) AS c FROM Orders"),
      db.getFirstAsync<{ c: number }>(
        "SELECT COUNT(*) AS c FROM Orders WHERE status != 'Selesai'"
      ),
      db.getFirstAsync<{ s: number }>(
        "SELECT COALESCE(SUM(total), 0) AS s FROM Orders"
      ),
      db.getFirstAsync<{ c: number }>("SELECT COUNT(*) AS c FROM Users"),
    ]);

  return {
    totalRestaurants: restoRow?.c ?? 0,
    totalFoods: foodRow?.c ?? 0,
    totalOrders: orderRow?.c ?? 0,
    activeOrders: activeRow?.c ?? 0,
    totalRevenue: revRow?.s ?? 0,
    totalUsers: userRow?.c ?? 0,
  };
}

export async function getAllOrdersGlobal(): Promise<AdminOrderRow[]> {
  await initializeDatabase();
  const db = await getDatabase();
  return db.getAllAsync<AdminOrderRow>(
    `SELECT
      o.*,
      u.nama AS customer_name,
      u.email AS customer_email,
      r.nama AS restaurant_name,
      r.alamat AS restaurant_address,
      r.latitude AS restaurant_lat,
      r.longitude AS restaurant_lng,
      r.foto_url AS restaurant_photo,
      c.nama AS courier_name,
      c.nomor_telepon AS courier_phone,
      c.plat_kendaraan AS courier_plate,
      c.rating AS courier_rating,
      c.foto_url AS courier_photo,
      COALESCE((SELECT SUM(od.jumlah) FROM Order_Details od WHERE od.order_id = o.order_id), 0) AS item_count
     FROM Orders o
     JOIN Users u ON u.user_id = o.user_id
     JOIN Restaurants r ON r.restaurant_id = o.restaurant_id
     JOIN Couriers c ON c.courier_id = o.courier_id
     ORDER BY o.order_id DESC`
  );
}

export async function addRestaurantAdmin(params: {
  nama: string;
  kategori: Exclude<Restaurant["kategori"], "Semua">;
  alamat: string;
  rating: number;
  jam_buka: string;
  latitude: number;
  longitude: number;
  foto_url?: string;
}): Promise<number> {
  await initializeDatabase();
  const db = await getDatabase();
  const photo =
    params.foto_url?.trim() ||
    DEFAULT_CATEGORY_IMAGES[params.kategori] ||
    DEFAULT_CATEGORY_IMAGES["Nasi & Ayam"];

  const res = await db.runAsync(
    `INSERT INTO Restaurants
      (nama, kategori, alamat, rating, jam_buka, foto_url, latitude, longitude)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      params.nama.trim(),
      params.kategori,
      params.alamat.trim(),
      params.rating,
      params.jam_buka.trim() || "09.00 - 21.00",
      photo,
      params.latitude,
      params.longitude,
    ]
  );
  return res.lastInsertRowId;
}

export async function deleteRestaurantAdmin(
  restaurantId: number
): Promise<void> {
  await initializeDatabase();
  const db = await getDatabase();
  // Hapus pesanan terkait restoran dulu agar foreign key tetap konsisten
  await db.runAsync("DELETE FROM Orders WHERE restaurant_id = ?", [
    restaurantId,
  ]);
  await db.runAsync("DELETE FROM Restaurants WHERE restaurant_id = ?", [
    restaurantId,
  ]);
}

export async function addFoodAdmin(params: {
  restaurant_id: number;
  nama_makanan: string;
  deskripsi: string;
  kategori: Food["kategori"];
  harga: number;
  foto_url?: string;
}): Promise<number> {
  await initializeDatabase();
  const db = await getDatabase();
  const photo =
    params.foto_url?.trim() ||
    DEFAULT_CATEGORY_IMAGES[params.kategori] ||
    DEFAULT_CATEGORY_IMAGES["Nasi & Ayam"];

  const res = await db.runAsync(
    `INSERT INTO Foods
      (restaurant_id, nama_makanan, deskripsi, kategori, harga, foto_url, is_available)
     VALUES (?, ?, ?, ?, ?, ?, 1)`,
    [
      params.restaurant_id,
      params.nama_makanan.trim(),
      params.deskripsi.trim() || "Menu spesial pilihan sekitar kampus.",
      params.kategori,
      params.harga,
      photo,
    ]
  );
  return res.lastInsertRowId;
}

