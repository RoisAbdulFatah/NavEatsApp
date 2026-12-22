-- ============================================================================
-- NavEats GIS Food Delivery — Skema Database PostgreSQL + PostGIS (Supabase)
-- Studi Kasus: Sekitar Universitas Langlangbuana Bandung & Kota Bandung
-- Digunakan bersama oleh Web Admin PHP (Render) & Aplikasi Mobile Expo (APK)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS users (
  user_id SERIAL PRIMARY KEY,
  nama VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'Pelanggan'
    CHECK (role IN ('Pelanggan', 'Admin Demo')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS restaurants (
  restaurant_id SERIAL PRIMARY KEY,
  nama VARCHAR(150) NOT NULL,
  kategori VARCHAR(60) NOT NULL,
  alamat VARCHAR(255) NOT NULL,
  rating NUMERIC(3,1) NOT NULL DEFAULT 4.5,
  jam_buka VARCHAR(50) NOT NULL DEFAULT '09.00 - 21.00',
  foto_url TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  geom GEOGRAPHY(POINT, 4326)
);

CREATE INDEX IF NOT EXISTS idx_restaurants_coords ON restaurants (latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_restaurants_kategori ON restaurants (kategori);
CREATE INDEX IF NOT EXISTS idx_restaurants_geom ON restaurants USING GIST (geom);

CREATE TABLE IF NOT EXISTS foods (
  food_id SERIAL PRIMARY KEY,
  restaurant_id INTEGER NOT NULL REFERENCES restaurants(restaurant_id) ON DELETE CASCADE,
  nama_makanan VARCHAR(150) NOT NULL,
  deskripsi TEXT NOT NULL,
  kategori VARCHAR(60) NOT NULL,
  harga INTEGER NOT NULL,
  foto_url TEXT NOT NULL,
  is_available SMALLINT NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_foods_restaurant ON foods (restaurant_id);

CREATE TABLE IF NOT EXISTS couriers (
  courier_id SERIAL PRIMARY KEY,
  nama VARCHAR(120) NOT NULL,
  nomor_telepon VARCHAR(30) NOT NULL,
  plat_kendaraan VARCHAR(30) NOT NULL,
  rating NUMERIC(3,1) NOT NULL DEFAULT 4.9,
  foto_url TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  order_id SERIAL PRIMARY KEY,
  order_code VARCHAR(30) NOT NULL UNIQUE,
  user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  restaurant_id INTEGER NOT NULL REFERENCES restaurants(restaurant_id) ON DELETE CASCADE,
  courier_id INTEGER NOT NULL REFERENCES couriers(courier_id),
  tanggal TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  alamat_pengiriman VARCHAR(255) NOT NULL,
  tujuan_lat DOUBLE PRECISION NOT NULL,
  tujuan_lng DOUBLE PRECISION NOT NULL,
  jarak_km DOUBLE PRECISION NOT NULL,
  ongkir INTEGER NOT NULL,
  biaya_layanan INTEGER NOT NULL DEFAULT 1000,
  total INTEGER NOT NULL,
  metode_bayar VARCHAR(60) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Dikonfirmasi'
    CHECK (status IN ('Dikonfirmasi', 'Dimasak', 'Diantar', 'Selesai')),
  catatan TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_orders_user ON orders (user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);

CREATE TABLE IF NOT EXISTS order_details (
  detail_id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
  food_id INTEGER NOT NULL REFERENCES foods(food_id) ON DELETE CASCADE,
  jumlah INTEGER NOT NULL,
  harga INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_order_details_order ON order_details (order_id);

CREATE TABLE IF NOT EXISTS delivery_locations (
  delivery_id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_delivery_order ON delivery_locations (order_id);
