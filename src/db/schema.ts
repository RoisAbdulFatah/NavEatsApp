/**
 * DDL Skema Database SQLite Lokal (7 Tabel Wajib + App_Settings).
 * Catatan GIS: Kolom latitude & longitude diindeks untuk kueri spasial cepat
 * (ekuivalen dengan tipe GEOGRAPHY(POINT, 4326) pada PostgreSQL/PostGIS).
 */
export const CREATE_TABLES_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS Users (
  user_id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Pelanggan',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS Restaurants (
  restaurant_id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama TEXT NOT NULL,
  kategori TEXT NOT NULL,
  alamat TEXT NOT NULL,
  rating REAL NOT NULL DEFAULT 4.5,
  jam_buka TEXT NOT NULL DEFAULT '09.00 - 21.00',
  foto_url TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS Foods (
  food_id INTEGER PRIMARY KEY AUTOINCREMENT,
  restaurant_id INTEGER NOT NULL,
  nama_makanan TEXT NOT NULL,
  deskripsi TEXT NOT NULL,
  kategori TEXT NOT NULL,
  harga INTEGER NOT NULL,
  foto_url TEXT NOT NULL,
  is_available INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (restaurant_id) REFERENCES Restaurants(restaurant_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS Couriers (
  courier_id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama TEXT NOT NULL,
  nomor_telepon TEXT NOT NULL,
  plat_kendaraan TEXT NOT NULL,
  rating REAL NOT NULL DEFAULT 4.9,
  foto_url TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS Orders (
  order_id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_code TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL,
  restaurant_id INTEGER NOT NULL,
  courier_id INTEGER NOT NULL,
  tanggal TEXT NOT NULL,
  alamat_pengiriman TEXT NOT NULL,
  tujuan_lat REAL NOT NULL,
  tujuan_lng REAL NOT NULL,
  jarak_km REAL NOT NULL,
  ongkir INTEGER NOT NULL,
  biaya_layanan INTEGER NOT NULL DEFAULT 1000,
  total INTEGER NOT NULL,
  metode_bayar TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Dikonfirmasi',
  catatan TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (user_id) REFERENCES Users(user_id),
  FOREIGN KEY (restaurant_id) REFERENCES Restaurants(restaurant_id),
  FOREIGN KEY (courier_id) REFERENCES Couriers(courier_id)
);

CREATE TABLE IF NOT EXISTS Order_Details (
  detail_id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  food_id INTEGER NOT NULL,
  jumlah INTEGER NOT NULL,
  harga INTEGER NOT NULL,
  FOREIGN KEY (order_id) REFERENCES Orders(order_id) ON DELETE CASCADE,
  FOREIGN KEY (food_id) REFERENCES Foods(food_id)
);

CREATE TABLE IF NOT EXISTS Delivery_Locations (
  delivery_id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  timestamp TEXT NOT NULL,
  FOREIGN KEY (order_id) REFERENCES Orders(order_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS App_Settings (
  setting_key TEXT PRIMARY KEY,
  setting_value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_restaurants_coords ON Restaurants(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_foods_restaurant ON Foods(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_orders_user ON Orders(user_id);
CREATE INDEX IF NOT EXISTS idx_delivery_order ON Delivery_Locations(order_id);
`;

export const DROP_TABLES_SQL = `
PRAGMA foreign_keys = OFF;
DROP TABLE IF EXISTS Delivery_Locations;
DROP TABLE IF EXISTS Order_Details;
DROP TABLE IF EXISTS Orders;
DROP TABLE IF EXISTS Foods;
DROP TABLE IF EXISTS Couriers;
DROP TABLE IF EXISTS Restaurants;
DROP TABLE IF EXISTS Users;
DROP TABLE IF EXISTS App_Settings;
PRAGMA foreign_keys = ON;
`;
