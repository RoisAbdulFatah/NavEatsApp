# NavEats — Aplikasi Pemesanan Makanan Berbasis GIS (Android / Expo)

Aplikasi pemesanan makanan berbasis lokasi (*Geographic Information System / GIS*) untuk wilayah sekitar **Universitas Langlangbuana Bandung** dan Kota Bandung, dibangun menggunakan **Expo (React Native + TypeScript)**, **NativeWind**, **OpenStreetMap + Leaflet**, **OSRM Routing**, dan **SQLite Lokal (`expo-sqlite`)**.

---

## Fitur Utama & Integrasi GIS

### 8 Fitur GIS Wajib
| Fitur GIS | Implementasi di NavEats |
| :--- | :--- |
| **GPS** | `expo-location` mengambil koordinat perangkat secara langsung (`latitude`, `longitude`). |
| **Geolocation** | Pilihan titik lokasi **Universitas Langlangbuana Bandung** (`-6.9310, 107.6152`) dan **Rumah** (`-6.9246, 107.7495`). |
| **Digital Mapping** | Peta digital interaktif berbasis **OpenStreetMap** via Leaflet WebView (gratis tanpa API key). |
| **Spatial Database** | **SQLite (`expo-sqlite`)** dengan 7 tabel wajib (`Users`, `Restaurants`, `Foods`, `Orders`, `Order_Details`, `Couriers`, `Delivery_Locations`) + indeks koordinat. |
| **Nearest Restaurant** | Pengurutan otomatis restoran terdekat berdasarkan jarak geografis + filter radius **1 km – 5 km**. |
| **Distance Calculation** | Perhitungan jarak garis lurus menggunakan **Rumus Haversine** ($R = 6371\text{ km}$) dan estimasi jarak jaringan jalan. |
| **Route Mapping** | Pengambilan rute jaringan jalan nyata via **OSRM Public API** (*GeoJSON LineString*) lengkap dengan *offline fallback*. |
| **Spatial Visualization** | Persebaran marker rating restoran, lingkaran *buffer radius* 1–5 km, titik GPS, garis rute jalan, dan animasi pergerakan kurir. |

### Halaman & Hak Akses (RBAC)
- **Autentikasi (`Login` & `Daftar`):** Mendukung peran **Pelanggan** dan **Admin** dengan hashing kata sandi SHA-256 (`expo-crypto`).
- **Pelanggan (4 Tab Utama + Alur Pemesanan):**
  1. **Beranda:** Pilihan lokasi Unla Bandung / Rumah, pencarian restoran & menu, filter kategori, Rekomendasi Terbaik (jarak + rating), dan Restoran Terdekat.
  2. **Peta GIS Interaktif:** Visualisasi 12 restoran Kota Bandung, filter radius 1–5 km, perbandingan jarak Haversine vs rute jalan.
  3. **Detail Restoran & Menu:** Informasi koordinat, jarak GIS, 32+ menu makanan, dan keranjang mengambang.
  4. **Keranjang & Checkout:** Konfirmasi titik pengiriman, ongkir berbasis jarak, dan simulasi pembayaran (QRIS / E-Wallet / COD).
  5. **Pelacakan Pesanan Live:** Peta rute OSRM, animasi pergerakan kurir yang terekam ke tabel `Delivery_Locations`, *4-step status tracker*, dan tombol percepat simulasi.
  6. **Profil & Statistik GIS:** 4 KPI ringkasan, grafik persebaran kategori restoran, dan pengaturan lokasi.
- **Panel Admin GIS (Standalone):**
  - Akun Admin diarahkan langsung ke **Panel Admin GIS** untuk memantau omzet global, mengubah status seluruh pesanan pelanggan, menambah/menghapus titik spasial restoran (termasuk ambil koordinat GPS HP), dan menambah menu makanan baru.

---

## Tech Stack

- **Framework:** Expo SDK 58 (React Native + Expo Router + TypeScript)
- **Styling:** NativeWind v4 (Tailwind CSS) dengan tema *Crisp White & Deep Navy* (`#0F2942`)
- **Database Lokal:** `expo-sqlite` (7 tabel relasional + seed data 12 restoran Bandung & 32 menu)
- **GIS & Peta:** `expo-location`, OpenStreetMap + Leaflet (`react-native-webview`), OSRM Routing API, Rumus Haversine
- **Tipografi & Ikon:** `Plus Jakarta Sans`, `Spline Sans Mono`, `@expo/vector-icons`

---

## Cara Menjalankan Proyek

```bash
# 1. Install dependensi
npm install

# 2. Jalankan server pengembangan Expo
npx expo start
```

Buka menggunakan aplikasi **Expo Go** di HP Android pada jaringan Wi-Fi yang sama, atau jalankan di emulator Android (`npm run android`).

### Akun Awal (Seed Data)
| Peran | Email | Kata Sandi |
| :--- | :--- | :--- |
| **Pelanggan** | `mahasiswa@unla.ac.id` | `kampus2026` |
| **Admin** | `admin@unla.ac.id` | `admin2026` |
