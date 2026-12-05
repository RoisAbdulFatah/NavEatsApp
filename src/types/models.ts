export type UserRole = "Pelanggan" | "Admin Demo";

export type FoodCategory =
  | "Semua"
  | "Nasi & Ayam"
  | "Mie & Bakso"
  | "Cepat Saji"
  | "Kopi & Minuman"
  | "Jajanan";

export type OrderStatus = "Dikonfirmasi" | "Dimasak" | "Diantar" | "Selesai";

export type PaymentMethod =
  | "QRIS (Simulasi)"
  | "E-Wallet (Simulasi)"
  | "Tunai di Tempat (COD)";

export interface Coordinate {
  latitude: number;
  longitude: number;
}

export interface CampusConfig {
  name: string;
  address: string;
  latitude: number;
  longitude: number;
}

export interface User {
  user_id: number;
  nama: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

export interface Restaurant {
  restaurant_id: number;
  nama: string;
  kategori: Exclude<FoodCategory, "Semua">;
  alamat: string;
  rating: number;
  jam_buka: string;
  foto_url: string;
  latitude: number;
  longitude: number;
}

export interface RestaurantWithDistance extends Restaurant {
  distance_km: number;
  estimated_route_km: number;
  estimated_minutes: number;
  recommendation_score: number;
}

export interface Food {
  food_id: number;
  restaurant_id: number;
  nama_makanan: string;
  deskripsi: string;
  kategori: Exclude<FoodCategory, "Semua">;
  harga: number;
  foto_url: string;
  is_available: number;
}

export interface Courier {
  courier_id: number;
  nama: string;
  nomor_telepon: string;
  plat_kendaraan: string;
  rating: number;
  foto_url: string;
}

export interface Order {
  order_id: number;
  order_code: string;
  user_id: number;
  restaurant_id: number;
  courier_id: number;
  tanggal: string;
  alamat_pengiriman: string;
  tujuan_lat: number;
  tujuan_lng: number;
  jarak_km: number;
  ongkir: number;
  biaya_layanan: number;
  total: number;
  metode_bayar: PaymentMethod;
  status: OrderStatus;
  catatan: string;
}

export interface OrderDetail {
  detail_id: number;
  order_id: number;
  food_id: number;
  jumlah: number;
  harga: number;
}

export interface OrderDetailWithFood extends OrderDetail {
  nama_makanan: string;
  foto_url: string;
}

export interface DeliveryLocation {
  delivery_id: number;
  order_id: number;
  latitude: number;
  longitude: number;
  timestamp: string;
}

export interface OrderWithRelations extends Order {
  restaurant_name: string;
  restaurant_address: string;
  restaurant_lat: number;
  restaurant_lng: number;
  restaurant_photo: string;
  courier_name: string;
  courier_phone: string;
  courier_plate: string;
  courier_rating: number;
  courier_photo: string;
  item_count: number;
  items?: OrderDetailWithFood[];
}

export interface CartItem {
  food: Food;
  restaurant: Restaurant;
  quantity: number;
}

export interface RouteResult {
  coordinates: Coordinate[];
  distanceKm: number;
  durationMinutes: number;
  source: "osrm" | "haversine-fallback";
}

export interface CategoryDistribution {
  kategori: string;
  count: number;
}

export interface GisStatistics {
  totalRestaurants: number;
  totalFoods: number;
  totalTransactions: number;
  averageDistanceKm: number;
  categoryDistribution: CategoryDistribution[];
}
