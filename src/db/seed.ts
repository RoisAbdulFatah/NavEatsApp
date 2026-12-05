import type {
  Courier,
  Food,
  OrderStatus,
  PaymentMethod,
  Restaurant,
  UserRole,
} from "@/types/models";

export interface SeedUser {
  nama: string;
  email: string;
  password: string;
  role: UserRole;
}

export type SeedRestaurant = Omit<Restaurant, "restaurant_id">;
export type SeedFood = Omit<Food, "food_id" | "restaurant_id"> & {
  restaurant_index: number; // 1-based index matching SEED_RESTAURANTS
};
export type SeedCourier = Omit<Courier, "courier_id">;

export interface SeedOrder {
  order_code: string;
  user_email: string;
  restaurant_index: number;
  courier_index: number;
  tanggal: string;
  alamat_pengiriman: string;
  tujuan_lat: number;
  tujuan_lng: number;
  jarak_km: number;
  ongkir: number;
  biaya_layanan: number;
  metode_bayar: PaymentMethod;
  status: OrderStatus;
  catatan: string;
  items: { food_name: string; jumlah: number }[];
}

export const SEED_USERS: SeedUser[] = [
  {
    nama: "Mahasiswa Unla",
    email: "mahasiswa@unla.ac.id",
    password: "kampus2026",
    role: "Pelanggan",
  },
  {
    nama: "Admin NavEats",
    email: "admin@unla.ac.id",
    password: "admin2026",
    role: "Admin Demo",
  },
];

const IMG = {
  geprek:
    "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=640&q=80",
  ayamBakar:
    "https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=640&q=80",
  sunda:
    "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=640&q=80",
  bebek:
    "https://images.unsplash.com/photo-1606728035253-49e8a23146de?auto=format&fit=crop&w=640&q=80",
  bakso:
    "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=640&q=80",
  mieAyam:
    "https://images.unsplash.com/photo-1552611052-33e04de081de?auto=format&fit=crop&w=640&q=80",
  ramen:
    "https://images.unsplash.com/photo-1557872943-16a5ac26437e?auto=format&fit=crop&w=640&q=80",
  riceBowl:
    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=640&q=80",
  burger:
    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=640&q=80",
  fries:
    "https://images.unsplash.com/photo-1576107232684-1279f390859f?auto=format&fit=crop&w=640&q=80",
  kopi:
    "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=640&q=80",
  matcha:
    "https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=640&q=80",
  batagor:
    "https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=640&q=80",
  tahu:
    "https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=640&q=80",
  esTeh:
    "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=640&q=80",
  courier1:
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
  courier2:
    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80",
  courier3:
    "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=200&q=80",
  courier4:
    "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=200&q=80",
};

/**
 * 12 Tempat Makan di sekitar Kota Bandung (berpusat di Universitas Langlangbuana, Jl. Karapitan)
 * Tersebar dalam radius ~0.2 km hingga ~3.9 km dari Unla.
 */
export const SEED_RESTAURANTS: SeedRestaurant[] = [
  {
    nama: "Ayam Geprek Pangeran Karapitan",
    kategori: "Nasi & Ayam",
    alamat: "Jl. Karapitan No. 89, Bandung",
    rating: 4.8,
    jam_buka: "09.00 - 21.30",
    foto_url: IMG.geprek,
    latitude: -6.9292,
    longitude: 107.6143,
  },
  {
    nama: "Sate & Ayam Bakar Lengkong",
    kategori: "Nasi & Ayam",
    alamat: "Jl. Lengkong Kecil No. 45, Bandung",
    rating: 4.8,
    jam_buka: "10.00 - 22.00",
    foto_url: IMG.ayamBakar,
    latitude: -6.9259,
    longitude: 107.6148,
  },
  {
    nama: "Warung Nasi Ibu Imas Balonggede",
    kategori: "Nasi & Ayam",
    alamat: "Jl. Balonggede No. 67, Bandung",
    rating: 4.9,
    jam_buka: "08.00 - 21.00",
    foto_url: IMG.sunda,
    latitude: -6.9265,
    longitude: 107.6064,
  },
  {
    nama: "Bebek Goreng Dipatiukur",
    kategori: "Nasi & Ayam",
    alamat: "Jl. Dipatiukur No. 65, Bandung",
    rating: 4.7,
    jam_buka: "11.00 - 22.00",
    foto_url: IMG.bebek,
    latitude: -6.8965,
    longitude: 107.6175,
  },
  {
    nama: "Mie Bakso Akung Lodaya",
    kategori: "Mie & Bakso",
    alamat: "Jl. Lodaya No. 123, Bandung",
    rating: 4.8,
    jam_buka: "10.00 - 20.00",
    foto_url: IMG.bakso,
    latitude: -6.9302,
    longitude: 107.6219,
  },
  {
    nama: "Bakmi Linggarjati Alun-Alun",
    kategori: "Mie & Bakso",
    alamat: "Jl. Balonggede No. 1, Bandung",
    rating: 4.7,
    jam_buka: "08.30 - 19.30",
    foto_url: IMG.mieAyam,
    latitude: -6.9228,
    longitude: 107.6075,
  },
  {
    nama: "Ramen Bajuri Burangrang",
    kategori: "Mie & Bakso",
    alamat: "Jl. Burangrang No. 28, Bandung",
    rating: 4.7,
    jam_buka: "11.00 - 22.00",
    foto_url: IMG.ramen,
    latitude: -6.9271,
    longitude: 107.6184,
  },
  {
    nama: "Rice Bowl & Katsu Cikawao",
    kategori: "Cepat Saji",
    alamat: "Jl. Cikawao No. 32, Bandung",
    rating: 4.6,
    jam_buka: "10.00 - 21.30",
    foto_url: IMG.riceBowl,
    latitude: -6.9264,
    longitude: 107.6158,
  },
  {
    nama: "Burger Bros Braga",
    kategori: "Cepat Saji",
    alamat: "Jl. Braga No. 74, Bandung",
    rating: 4.7,
    jam_buka: "10.30 - 22.30",
    foto_url: IMG.burger,
    latitude: -6.9175,
    longitude: 107.6094,
  },
  {
    nama: "Kopi Toko Djawa Braga",
    kategori: "Kopi & Minuman",
    alamat: "Jl. Braga No. 81, Bandung",
    rating: 4.9,
    jam_buka: "08.00 - 22.00",
    foto_url: IMG.kopi,
    latitude: -6.9179,
    longitude: 107.6096,
  },
  {
    nama: "Kopi Anjis Bengawan",
    kategori: "Kopi & Minuman",
    alamat: "Jl. Bengawan No. 34, Bandung",
    rating: 4.8,
    jam_buka: "07.30 - 22.30",
    foto_url: IMG.matcha,
    latitude: -6.9108,
    longitude: 107.6295,
  },
  {
    nama: "Batagor Kingsley Veteran",
    kategori: "Jajanan",
    alamat: "Jl. Veteran No. 25, Bandung",
    rating: 4.8,
    jam_buka: "09.00 - 20.30",
    foto_url: IMG.batagor,
    latitude: -6.9196,
    longitude: 107.6147,
  },
];

/**
 * 32 Menu Makanan & Minuman Khas & Favorit Kota Bandung
 */
export const SEED_FOODS: SeedFood[] = [
  // 1. Ayam Geprek Pangeran Karapitan (4 menu)
  {
    restaurant_index: 1,
    nama_makanan: "Ayam Geprek Sambal Matah",
    deskripsi:
      "Ayam krispi geprek dengan sambal matah segar, nasi hangat, dan lalapan.",
    kategori: "Nasi & Ayam",
    harga: 18000,
    foto_url: IMG.geprek,
    is_available: 1,
  },
  {
    restaurant_index: 1,
    nama_makanan: "Ayam Geprek Keju Mozzarella",
    deskripsi:
      "Ayam geprek pedas level pilihan dengan lelehan keju mozzarella gurih.",
    kategori: "Nasi & Ayam",
    harga: 23000,
    foto_url: IMG.ayamBakar,
    is_available: 1,
  },
  {
    restaurant_index: 1,
    nama_makanan: "Nasi Kulit Ayam Crispy Sambal Ijo",
    deskripsi:
      "Kulit ayam goreng super renyah dengan nasi pulen dan sambal cabai hijau.",
    kategori: "Nasi & Ayam",
    harga: 17000,
    foto_url: IMG.riceBowl,
    is_available: 1,
  },
  {
    restaurant_index: 1,
    nama_makanan: "Es Teh Leci Segar",
    deskripsi: "Teh melati seduh segar dengan sirup dan buah leci dingin.",
    kategori: "Kopi & Minuman",
    harga: 8000,
    foto_url: IMG.esTeh,
    is_available: 1,
  },

  // 2. Sate & Ayam Bakar Lengkong (3 menu)
  {
    restaurant_index: 2,
    nama_makanan: "Ayam Bakar Madu Lengkong",
    deskripsi:
      "Paha ayam bakar bumbu kecap madu khas Bandung dengan sambal terasi.",
    kategori: "Nasi & Ayam",
    harga: 22000,
    foto_url: IMG.ayamBakar,
    is_available: 1,
  },
  {
    restaurant_index: 2,
    nama_makanan: "Sate Maranggi Sapi (10 Tusuk)",
    deskripsi:
      "Sate sapi empuk marinasi rempah dengan sambal oncom & tomat segar.",
    kategori: "Nasi & Ayam",
    harga: 28000,
    foto_url: IMG.sunda,
    is_available: 1,
  },
  {
    restaurant_index: 2,
    nama_makanan: "Paket Nasi Ayam Penyet Komplit",
    deskripsi:
      "Nasi putih, ayam penyet bumbu kuning, tahu tempe, dan es teh manis.",
    kategori: "Nasi & Ayam",
    harga: 24000,
    foto_url: IMG.geprek,
    is_available: 1,
  },

  // 3. Warung Nasi Ibu Imas Balonggede (3 menu)
  {
    restaurant_index: 3,
    nama_makanan: "Nasi Ayam Bakar Sambal Dadak",
    deskripsi:
      "Ayam bakar gurih legendaris khas Sunda disajikan dengan sambal dadak & karedok leunca.",
    kategori: "Nasi & Ayam",
    harga: 26000,
    foto_url: IMG.sunda,
    is_available: 1,
  },
  {
    restaurant_index: 3,
    nama_makanan: "Nasi Empal Gepuk Sunda",
    deskripsi:
      "Daging sapi gepuk manis gurih empuk dengan taburan bawang goreng dan lalapan.",
    kategori: "Nasi & Ayam",
    harga: 28000,
    foto_url: IMG.ayamBakar,
    is_available: 1,
  },
  {
    restaurant_index: 3,
    nama_makanan: "Karedok Leunca & Tahu Tempe",
    deskripsi:
      "Karedok leunca pedas segar khas Bandung dilengkapi tahu dan tempe goreng.",
    kategori: "Nasi & Ayam",
    harga: 14000,
    foto_url: IMG.tahu,
    is_available: 1,
  },

  // 4. Bebek Goreng Dipatiukur (2 menu)
  {
    restaurant_index: 4,
    nama_makanan: "Bebek Goreng Kremes Dipatiukur",
    deskripsi:
      "Bebek goreng empuk tanpa bau amis dengan kremesan renyah dan sambal korek.",
    kategori: "Nasi & Ayam",
    harga: 29000,
    foto_url: IMG.bebek,
    is_available: 1,
  },
  {
    restaurant_index: 4,
    nama_makanan: "Bebek Bakar Bumbu Hitam",
    deskripsi: "Bebek bakar rempah khas dengan bumbu hitam gurih pedas dan lalapan.",
    kategori: "Nasi & Ayam",
    harga: 31000,
    foto_url: IMG.ayamBakar,
    is_available: 1,
  },

  // 5. Mie Bakso Akung Lodaya (3 menu)
  {
    restaurant_index: 5,
    nama_makanan: "Mie Yamin Manis BPTSK Komplit",
    deskripsi:
      "Mie yamin legendaris Lodaya dengan bakso, pangsit, tahu, siomay, dan ceker.",
    kategori: "Mie & Bakso",
    harga: 28000,
    foto_url: IMG.bakso,
    is_available: 1,
  },
  {
    restaurant_index: 5,
    nama_makanan: "Bakso Urat Kuah Kaldu Sapi",
    deskripsi:
      "Bakso urat sapi asli kenyal dalam kuah kaldu hangat gurih dan taburan seledri.",
    kategori: "Mie & Bakso",
    harga: 22000,
    foto_url: IMG.bakso,
    is_available: 1,
  },
  {
    restaurant_index: 5,
    nama_makanan: "Mie Yamin Asin Bakso Pangsit",
    deskripsi:
      "Mie yamin asin gurih dengan topping ayam suwir, bakso halus, dan pangsit kuah.",
    kategori: "Mie & Bakso",
    harga: 24000,
    foto_url: IMG.mieAyam,
    is_available: 1,
  },

  // 6. Bakmi Linggarjati Alun-Alun (2 menu)
  {
    restaurant_index: 6,
    nama_makanan: "Mie Yamin Manis Bakso Linggarjati",
    deskripsi:
      "Bakmi klasik Bandung sejak 1950 dengan kuah bakso hangat dan acar timun.",
    kategori: "Mie & Bakso",
    harga: 25000,
    foto_url: IMG.mieAyam,
    is_available: 1,
  },
  {
    restaurant_index: 6,
    nama_makanan: "Pangsit Rebus Kuah Kaldu",
    deskripsi: "Pangsit ayam lembut dalam kuah kaldu gurih khas Linggarjati.",
    kategori: "Mie & Bakso",
    harga: 19000,
    foto_url: IMG.batagor,
    is_available: 1,
  },

  // 7. Ramen Bajuri Burangrang (3 menu)
  {
    restaurant_index: 7,
    nama_makanan: "Chicken Katsu Shoyu Ramen",
    deskripsi:
      "Kaldu ayam shoyu hangat dengan potongan chicken katsu renyah dan telur ajitama.",
    kategori: "Mie & Bakso",
    harga: 26000,
    foto_url: IMG.ramen,
    is_available: 1,
  },
  {
    restaurant_index: 7,
    nama_makanan: "Spicy Miso Ramen Burangrang",
    deskripsi:
      "Kuah miso pedas creamy dengan jagung manis, nori, dan ayam panggang.",
    kategori: "Mie & Bakso",
    harga: 25000,
    foto_url: IMG.ramen,
    is_available: 1,
  },
  {
    restaurant_index: 7,
    nama_makanan: "Beef Curry Udon",
    deskripsi: "Mie udon kenyal dengan saus kari Jepang kental dan irisan daging sapi.",
    kategori: "Mie & Bakso",
    harga: 28000,
    foto_url: IMG.mieAyam,
    is_available: 1,
  },

  // 8. Rice Bowl & Katsu Cikawao (3 menu)
  {
    restaurant_index: 8,
    nama_makanan: "Rice Bowl Chicken Salted Egg",
    deskripsi: "Ayam popcorn krispi berselimut saus telur asin creamy di atas nasi.",
    kategori: "Cepat Saji",
    harga: 22000,
    foto_url: IMG.riceBowl,
    is_available: 1,
  },
  {
    restaurant_index: 8,
    nama_makanan: "Chicken Katsu Curry Rice",
    deskripsi: "Ayam katsu renyah disiram kuah kari Jepang hangat dengan nasi pulen.",
    kategori: "Cepat Saji",
    harga: 24000,
    foto_url: IMG.sunda,
    is_available: 1,
  },
  {
    restaurant_index: 8,
    nama_makanan: "Rice Bowl Beef Teriyaki",
    deskripsi: "Irisan daging sapi saus teriyaki manis gurih dengan telur setengah matang.",
    kategori: "Cepat Saji",
    harga: 25000,
    foto_url: IMG.geprek,
    is_available: 1,
  },

  // 9. Burger Bros Braga (3 menu)
  {
    restaurant_index: 9,
    nama_makanan: "Classic Smash Beef Burger",
    deskripsi:
      "Patty daging sapi panggang, keju cheddar leleh, selada segar, dan saus spesial.",
    kategori: "Cepat Saji",
    harga: 28000,
    foto_url: IMG.burger,
    is_available: 1,
  },
  {
    restaurant_index: 9,
    nama_makanan: "Crispy Chicken Burger Braga",
    deskripsi: "Fillet ayam krispi dengan coleslaw segar dan roti brioche lembut.",
    kategori: "Cepat Saji",
    harga: 24000,
    foto_url: IMG.burger,
    is_available: 1,
  },
  {
    restaurant_index: 9,
    nama_makanan: "Cheese French Fries",
    deskripsi: "Kentang goreng renyah porsi besar dengan saus keju creamy.",
    kategori: "Cepat Saji",
    harga: 16000,
    foto_url: IMG.fries,
    is_available: 1,
  },

  // 10. Kopi Toko Djawa Braga (2 menu)
  {
    restaurant_index: 10,
    nama_makanan: "Es Kopi Awan Signature",
    deskripsi:
      "Es kopi susu ikonik Jl. Braga dengan krim lembut manis gurih di atasnya.",
    kategori: "Kopi & Minuman",
    harga: 22000,
    foto_url: IMG.kopi,
    is_available: 1,
  },
  {
    restaurant_index: 10,
    nama_makanan: "Es Kopi Toko Djawa Gula Aren",
    deskripsi: "Espresso house blend berpadu susu segar dan gula aren khas Priangan.",
    kategori: "Kopi & Minuman",
    harga: 20000,
    foto_url: IMG.kopi,
    is_available: 1,
  },

  // 11. Kopi Anjis Bengawan (2 menu)
  {
    restaurant_index: 11,
    nama_makanan: "Kopi Sanger Dingin Bengawan",
    deskripsi: "Kopi sanger autentik racikan baristas Bengawan, creamy dan wangi.",
    kategori: "Kopi & Minuman",
    harga: 18000,
    foto_url: IMG.kopi,
    is_available: 1,
  },
  {
    restaurant_index: 11,
    nama_makanan: "Signature Uji Matcha Latte",
    deskripsi: "Bubuk matcha Jepang autentik dengan susu segar dingin.",
    kategori: "Kopi & Minuman",
    harga: 21000,
    foto_url: IMG.matcha,
    is_available: 1,
  },

  // 12. Batagor Kingsley Veteran (2 menu)
  {
    restaurant_index: 12,
    nama_makanan: "Batagor Ikan Tenggiri (Isi 4)",
    deskripsi:
      "Batagor renyah khas Bandung dengan ikan tenggiri asli, bumbu kacang kental, dan jeruk limo.",
    kategori: "Jajanan",
    harga: 24000,
    foto_url: IMG.batagor,
    is_available: 1,
  },
  {
    restaurant_index: 12,
    nama_makanan: "Siomay Bandung Komplit",
    deskripsi:
      "Siomay kukus hangat, tahu, kentang, dan telur dengan saus kacang gurih.",
    kategori: "Jajanan",
    harga: 22000,
    foto_url: IMG.tahu,
    is_available: 1,
  },
];

export const SEED_COURIERS: SeedCourier[] = [
  {
    nama: "Budi Santoso",
    nomor_telepon: "0812-3456-7890",
    plat_kendaraan: "D 4821 AB",
    rating: 4.9,
    foto_url: IMG.courier1,
  },
  {
    nama: "Dimas Prakoso",
    nomor_telepon: "0813-2244-9911",
    plat_kendaraan: "D 2190 CD",
    rating: 4.8,
    foto_url: IMG.courier2,
  },
  {
    nama: "Agus Setiawan",
    nomor_telepon: "0857-8812-3345",
    plat_kendaraan: "D 6054 EF",
    rating: 4.9,
    foto_url: IMG.courier3,
  },
  {
    nama: "Rendra Saputra",
    nomor_telepon: "0821-7765-4321",
    plat_kendaraan: "D 3318 GH",
    rating: 4.8,
    foto_url: IMG.courier4,
  },
];

export const SEED_ORDERS: SeedOrder[] = [
  {
    order_code: "NV-1024",
    user_email: "mahasiswa@unla.ac.id",
    restaurant_index: 1,
    courier_index: 1,
    tanggal: "2026-12-05T17:40:00+07:00",
    alamat_pengiriman: "Universitas Langlangbuana Bandung",
    tujuan_lat: -6.931046586202731,
    tujuan_lng: 107.61515102494555,
    jarak_km: 0.4,
    ongkir: 3500,
    biaya_layanan: 1000,
    metode_bayar: "QRIS (Simulasi)",
    status: "Diantar",
    catatan: "Titip di pos satpam gerbang Karapitan",
    items: [
      { food_name: "Ayam Geprek Sambal Matah", jumlah: 1 },
      { food_name: "Nasi Kulit Ayam Crispy Sambal Ijo", jumlah: 1 },
    ],
  },
  {
    order_code: "NV-1019",
    user_email: "mahasiswa@unla.ac.id",
    restaurant_index: 10,
    courier_index: 2,
    tanggal: "2026-12-04T14:15:00+07:00",
    alamat_pengiriman: "Universitas Langlangbuana Bandung",
    tujuan_lat: -6.931046586202731,
    tujuan_lng: 107.61515102494555,
    jarak_km: 1.9,
    ongkir: 5500,
    biaya_layanan: 1000,
    metode_bayar: "E-Wallet (Simulasi)",
    status: "Selesai",
    catatan: "Es sedikit",
    items: [{ food_name: "Es Kopi Awan Signature", jumlah: 2 }],
  },
];
