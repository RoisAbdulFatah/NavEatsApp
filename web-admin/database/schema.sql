-- ============================================================================
-- NavEats GIS Food Delivery — Skema Database MySQL (7 Tabel Wajib)
-- Studi Kasus: Sekitar Universitas Langlangbuana Bandung & Kota Bandung
-- Digunakan bersama oleh Web Admin PHP dan Aplikasi Mobile Expo (Android)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `naveats_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `naveats_db`;

SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS `users` (
  `user_id` INT AUTO_INCREMENT PRIMARY KEY,
  `nama` VARCHAR(120) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('Pelanggan', 'Admin Demo') NOT NULL DEFAULT 'Pelanggan',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `restaurants` (
  `restaurant_id` INT AUTO_INCREMENT PRIMARY KEY,
  `nama` VARCHAR(150) NOT NULL,
  `kategori` VARCHAR(60) NOT NULL,
  `alamat` VARCHAR(255) NOT NULL,
  `rating` DECIMAL(3,1) NOT NULL DEFAULT 4.5,
  `jam_buka` VARCHAR(50) NOT NULL DEFAULT '09.00 - 21.00',
  `foto_url` TEXT NOT NULL,
  `latitude` DOUBLE NOT NULL,
  `longitude` DOUBLE NOT NULL,
  INDEX `idx_restaurants_coords` (`latitude`, `longitude`),
  INDEX `idx_restaurants_kategori` (`kategori`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `foods` (
  `food_id` INT AUTO_INCREMENT PRIMARY KEY,
  `restaurant_id` INT NOT NULL,
  `nama_makanan` VARCHAR(150) NOT NULL,
  `deskripsi` TEXT NOT NULL,
  `kategori` VARCHAR(60) NOT NULL,
  `harga` INT NOT NULL,
  `foto_url` TEXT NOT NULL,
  `is_available` TINYINT(1) NOT NULL DEFAULT 1,
  INDEX `idx_foods_restaurant` (`restaurant_id`),
  CONSTRAINT `fk_foods_restaurant`
    FOREIGN KEY (`restaurant_id`) REFERENCES `restaurants`(`restaurant_id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `couriers` (
  `courier_id` INT AUTO_INCREMENT PRIMARY KEY,
  `nama` VARCHAR(120) NOT NULL,
  `nomor_telepon` VARCHAR(30) NOT NULL,
  `plat_kendaraan` VARCHAR(30) NOT NULL,
  `rating` DECIMAL(3,1) NOT NULL DEFAULT 4.9,
  `foto_url` TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `orders` (
  `order_id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_code` VARCHAR(30) NOT NULL UNIQUE,
  `user_id` INT NOT NULL,
  `restaurant_id` INT NOT NULL,
  `courier_id` INT NOT NULL,
  `tanggal` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `alamat_pengiriman` VARCHAR(255) NOT NULL,
  `tujuan_lat` DOUBLE NOT NULL,
  `tujuan_lng` DOUBLE NOT NULL,
  `jarak_km` DOUBLE NOT NULL,
  `ongkir` INT NOT NULL,
  `biaya_layanan` INT NOT NULL DEFAULT 1000,
  `total` INT NOT NULL,
  `metode_bayar` VARCHAR(60) NOT NULL,
  `status` ENUM('Dikonfirmasi', 'Dimasak', 'Diantar', 'Selesai') NOT NULL DEFAULT 'Dikonfirmasi',
  `catatan` TEXT NOT NULL,
  INDEX `idx_orders_user` (`user_id`),
  INDEX `idx_orders_status` (`status`),
  CONSTRAINT `fk_orders_user`
    FOREIGN KEY (`user_id`) REFERENCES `users`(`user_id`)
    ON DELETE CASCADE,
  CONSTRAINT `fk_orders_restaurant`
    FOREIGN KEY (`restaurant_id`) REFERENCES `restaurants`(`restaurant_id`)
    ON DELETE CASCADE,
  CONSTRAINT `fk_orders_courier`
    FOREIGN KEY (`courier_id`) REFERENCES `couriers`(`courier_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `order_details` (
  `detail_id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_id` INT NOT NULL,
  `food_id` INT NOT NULL,
  `jumlah` INT NOT NULL,
  `harga` INT NOT NULL,
  INDEX `idx_order_details_order` (`order_id`),
  CONSTRAINT `fk_details_order`
    FOREIGN KEY (`order_id`) REFERENCES `orders`(`order_id`)
    ON DELETE CASCADE,
  CONSTRAINT `fk_details_food`
    FOREIGN KEY (`food_id`) REFERENCES `foods`(`food_id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `delivery_locations` (
  `delivery_id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_id` INT NOT NULL,
  `latitude` DOUBLE NOT NULL,
  `longitude` DOUBLE NOT NULL,
  `timestamp` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_delivery_order` (`order_id`),
  CONSTRAINT `fk_delivery_order`
    FOREIGN KEY (`order_id`) REFERENCES `orders`(`order_id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET FOREIGN_KEY_CHECKS = 1;
