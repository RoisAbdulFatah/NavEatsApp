import { MaterialIcons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { FOOD_CATEGORIES } from "@/config/campus";
import { useApp } from "@/context/AppContext";
import {
  addFoodAdmin,
  addRestaurantAdmin,
  deleteRestaurantAdmin,
  getAdminDashboardSummary,
  getAllOrdersGlobal,
  getFoodsByRestaurant,
  updateOrderStatus,
  type AdminDashboardSummary,
  type AdminOrderRow,
} from "@/db/database";
import { CARD_SHADOW, COLORS } from "@/theme/tokens";
import type { Food, OrderStatus, Restaurant } from "@/types/models";
import { formatCoordinate, formatDistance, formatRupiah } from "@/utils/gis";

type AdminTab = "orders" | "restaurants" | "menus";
type ConcreteCategory = Exclude<Restaurant["kategori"], "Semua">;

const CONCRETE_CATEGORIES = FOOD_CATEGORIES.filter(
  (c): c is ConcreteCategory => c !== "Semua"
);

const ORDER_STATUSES: OrderStatus[] = [
  "Dikonfirmasi",
  "Dimasak",
  "Diantar",
  "Selesai",
];

export default function AdminPanelScreen() {
  const { user, restaurants, userLocation, reloadRestaurants, logout } =
    useApp();

  const [activeTab, setActiveTab] = useState<AdminTab>("orders");
  const [summary, setSummary] = useState<AdminDashboardSummary>({
    totalRestaurants: 0,
    totalFoods: 0,
    totalOrders: 0,
    activeOrders: 0,
    totalRevenue: 0,
    totalUsers: 0,
  });
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [selectedRestoIdForMenu, setSelectedRestoIdForMenu] = useState<
    number | null
  >(null);
  const [foodsForSelectedResto, setFoodsForSelectedResto] = useState<Food[]>(
    []
  );
  const [loading, setLoading] = useState(true);

  // Modal Tambah Restoran GIS
  const [addRestoModal, setAddRestoModal] = useState(false);
  const [restoNama, setRestoNama] = useState("");
  const [restoKategori, setRestoKategori] =
    useState<ConcreteCategory>("Nasi & Ayam");
  const [restoAlamat, setRestoAlamat] = useState("");
  const [restoJamBuka, setRestoJamBuka] = useState("09.00 - 21.00");
  const [restoRating, setRestoRating] = useState("4.8");
  const [restoLat, setRestoLat] = useState(String(userLocation.latitude));
  const [restoLng, setRestoLng] = useState(String(userLocation.longitude));
  const [fetchingGps, setFetchingGps] = useState(false);

  // Modal Tambah Menu
  const [addMenuModal, setAddMenuModal] = useState(false);
  const [menuNama, setMenuNama] = useState("");
  const [menuDeskripsi, setMenuDeskripsi] = useState("");
  const [menuHarga, setMenuHarga] = useState("");

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [sum, allOrders] = await Promise.all([
        getAdminDashboardSummary(),
        getAllOrdersGlobal(),
      ]);
      setSummary(sum);
      setOrders(allOrders);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAdminData();
    }, [loadAdminData])
  );

  useEffect(() => {
    if (selectedRestoIdForMenu === null && restaurants.length > 0) {
      setSelectedRestoIdForMenu(restaurants[0].restaurant_id);
    }
  }, [restaurants, selectedRestoIdForMenu]);

  const loadFoodsForSelected = useCallback(async (restoId: number | null) => {
    if (!restoId) {
      setFoodsForSelectedResto([]);
      return;
    }
    const list = await getFoodsByRestaurant(restoId);
    setFoodsForSelectedResto(list);
  }, []);

  useEffect(() => {
    loadFoodsForSelected(selectedRestoIdForMenu);
  }, [selectedRestoIdForMenu, loadFoodsForSelected]);

  // Proteksi Hak Akses (RBAC)
  if (!user || user.role !== "Admin Demo") {
    return (
      <SafeAreaView className="flex-1 bg-canvas items-center justify-center px-6 gap-3">
        <View className="w-14 h-14 rounded-full bg-danger-tint items-center justify-center">
          <MaterialIcons name="lock" size={26} color={COLORS.danger} />
        </View>
        <Text className="font-title-bold text-[18px] text-text-primary text-center">
          Akses Terbatas (Admin Only)
        </Text>
        <Text className="font-body text-[13px] text-text-secondary text-center">
          Halaman Panel Admin GIS hanya dapat diakses oleh akun dengan hak akses
          Admin Demo.
        </Text>
        <Pressable
          onPress={() => router.replace("/(tabs)")}
          className="mt-2 px-5 py-3 rounded-md bg-primary"
        >
          <Text className="font-label-semibold text-[13px] text-on-primary">
            Kembali ke Beranda
          </Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const handleStatusChange = async (orderId: number, status: OrderStatus) => {
    await updateOrderStatus(orderId, status);
    await loadAdminData();
  };

  const handleUseCurrentGpsForResto = async () => {
    setFetchingGps(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Izin GPS Ditolak",
          "Menggunakan koordinat sekitar lokasi kampus saat ini."
        );
        setRestoLat(String(Number((userLocation.latitude + 0.0025).toFixed(5))));
        setRestoLng(String(Number((userLocation.longitude + 0.0025).toFixed(5))));
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setRestoLat(String(Number(pos.coords.latitude.toFixed(5))));
      setRestoLng(String(Number(pos.coords.longitude.toFixed(5))));
    } catch {
      setRestoLat(String(Number((userLocation.latitude + 0.002).toFixed(5))));
      setRestoLng(String(Number((userLocation.longitude + 0.002).toFixed(5))));
    } finally {
      setFetchingGps(false);
    }
  };

  const handleSaveRestaurant = async () => {
    const lat = Number(restoLat.replace(",", "."));
    const lng = Number(restoLng.replace(",", "."));
    const rating = Math.min(5, Math.max(1, Number(restoRating) || 4.7));

    if (!restoNama.trim() || !restoAlamat.trim()) {
      Alert.alert("Lengkapi Data", "Nama restoran dan alamat wajib diisi.");
      return;
    }
    if (
      Number.isNaN(lat) ||
      Number.isNaN(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      Alert.alert(
        "Koordinat Tidak Valid",
        "Masukkan latitude & longitude geografis yang benar."
      );
      return;
    }

    await addRestaurantAdmin({
      nama: restoNama,
      kategori: restoKategori,
      alamat: restoAlamat,
      jam_buka: restoJamBuka,
      rating,
      latitude: lat,
      longitude: lng,
    });

    setAddRestoModal(false);
    setRestoNama("");
    setRestoAlamat("");
    await reloadRestaurants();
    await loadAdminData();
    Alert.alert(
      "Restoran Ditambahkan",
      "Titik spasial restoran baru sudah tersimpan ke SQLite dan langsung tampil di Peta GIS."
    );
  };

  const handleDeleteRestaurant = (resto: Restaurant) => {
    Alert.alert(
      "Hapus Restoran",
      `Hapus "${resto.nama}" beserta menu terkait dari database lokal?`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: async () => {
            await deleteRestaurantAdmin(resto.restaurant_id);
            if (selectedRestoIdForMenu === resto.restaurant_id) {
              setSelectedRestoIdForMenu(null);
            }
            await reloadRestaurants();
            await loadAdminData();
          },
        },
      ]
    );
  };

  const handleSaveMenu = async () => {
    if (!selectedRestoIdForMenu) return;
    const hargaNum = Number(menuHarga.replace(/[^0-9]/g, ""));
    if (!menuNama.trim() || !hargaNum || hargaNum < 1000) {
      Alert.alert(
        "Lengkapi Data Menu",
        "Masukkan nama makanan dan harga minimal Rp 1.000."
      );
      return;
    }

    const parentResto = restaurants.find(
      (r) => r.restaurant_id === selectedRestoIdForMenu
    );

    await addFoodAdmin({
      restaurant_id: selectedRestoIdForMenu,
      nama_makanan: menuNama,
      deskripsi: menuDeskripsi,
      kategori: parentResto?.kategori ?? "Nasi & Ayam",
      harga: hargaNum,
    });

    setAddMenuModal(false);
    setMenuNama("");
    setMenuDeskripsi("");
    setMenuHarga("");
    await loadFoodsForSelected(selectedRestoIdForMenu);
    await loadAdminData();
    Alert.alert("Menu Tersimpan", "Menu baru berhasil ditambahkan ke restoran.");
  };

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      {/* Top App Bar (Standalone Admin Panel — tanpa Beranda) */}
      <View className="bg-surface border-b border-border px-4 py-3 flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-3 flex-1">
          <View className="w-9 h-9 rounded-md bg-primary items-center justify-center">
            <MaterialIcons
              name="admin-panel-settings"
              size={20}
              color={COLORS.onPrimary}
            />
          </View>
          <View className="flex-1">
            <Text className="font-title-bold text-[18px] text-text-primary">
              Panel Admin GIS
            </Text>
            <Text className="font-label text-[11px] text-text-secondary">
              {user.nama} • {user.email}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={async () => {
            await logout();
            router.replace("/login");
          }}
          className="flex-row items-center gap-1 px-3 py-1.5 rounded-full bg-danger-tint active:opacity-80"
        >
          <MaterialIcons name="logout" size={15} color={COLORS.danger} />
          <Text className="font-label-semibold text-[11px] text-danger">
            Keluar
          </Text>
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 bg-canvas"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 32,
          gap: 16,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* 2x2 Global KPI Grid */}
        <View className="gap-3">
          <View className="flex-row gap-3">
            <View
              style={CARD_SHADOW}
              className="flex-1 bg-primary rounded-lg p-3.5 gap-1"
            >
              <Text className="font-label text-[11px] text-primary-tint">
                Total Omzet Global
              </Text>
              <Text className="font-headline text-[18px] text-on-primary">
                {formatRupiah(summary.totalRevenue)}
              </Text>
              <Text className="font-label text-[11px] text-primary-tint">
                {summary.totalOrders} transaksi • {summary.activeOrders} aktif
              </Text>
            </View>

            <View
              style={CARD_SHADOW}
              className="flex-1 bg-surface rounded-lg border border-border p-3.5 gap-1"
            >
              <Text className="font-label text-[11px] text-text-secondary">
                Data Spasial GIS
              </Text>
              <Text className="font-headline text-[18px] text-primary">
                {summary.totalRestaurants} Titik
              </Text>
              <Text className="font-label text-[11px] text-text-secondary">
                {summary.totalFoods} menu • {summary.totalUsers} akun
              </Text>
            </View>
          </View>
        </View>

        {/* 3-Tab Segmented Switcher */}
        <View className="flex-row p-1 rounded-md bg-surface border border-border gap-1">
          {(
            [
              { key: "orders", label: "Pesanan" },
              { key: "restaurants", label: "Restoran GIS" },
              { key: "menus", label: "Menu" },
            ] as { key: AdminTab; label: string }[]
          ).map((t) => {
            const active = activeTab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setActiveTab(t.key)}
                className={`flex-1 py-2.5 rounded-sm items-center ${
                  active ? "bg-primary" : "bg-transparent"
                }`}
              >
                <Text
                  className={`font-label-semibold text-[12px] ${
                    active ? "text-on-primary" : "text-text-secondary"
                  }`}
                >
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {loading ? (
          <View className="py-10 items-center">
            <ActivityIndicator color={COLORS.primary} />
          </View>
        ) : null}

        {/* TAB 1: KELOLA PESANAN SEMUA USER */}
        {!loading && activeTab === "orders" ? (
          <View className="gap-3">
            <Text className="font-title text-[15px] text-text-primary">
              Semua Pesanan Pelanggan ({orders.length})
            </Text>

            {orders.length === 0 ? (
              <View className="bg-surface rounded-lg border border-border p-6 items-center">
                <Text className="font-body text-[13px] text-text-secondary">
                  Belum ada pesanan masuk.
                </Text>
              </View>
            ) : (
              orders.map((order) => (
                <View
                  key={order.order_id}
                  style={CARD_SHADOW}
                  className="bg-surface rounded-lg border border-border p-3.5 gap-3"
                >
                  <View className="flex-row items-start justify-between gap-2">
                    <View className="flex-1">
                      <Text className="font-mono text-[11px] text-primary-light">
                        #{order.order_code} • {order.customer_name}
                      </Text>
                      <Text className="font-title text-[15px] text-text-primary mt-0.5">
                        {order.restaurant_name}
                      </Text>
                      <Text className="font-body text-[12px] text-text-secondary">
                        {order.item_count} item •{" "}
                        {formatDistance(order.jarak_km)} •{" "}
                        {formatRupiah(order.total)}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() =>
                        router.push({
                          pathname: "/tracking/[id]",
                          params: { id: String(order.order_id) },
                        })
                      }
                      className="px-2.5 py-1.5 rounded-md bg-primary-tint"
                    >
                      <Text className="font-label-semibold text-[11px] text-primary">
                        Peta Rute
                      </Text>
                    </Pressable>
                  </View>

                  <View className="gap-1.5 pt-2 border-t border-border">
                    <Text className="font-label text-[11px] text-text-secondary">
                      Ubah Status Pesanan:
                    </Text>
                    <View className="flex-row flex-wrap gap-1.5">
                      {ORDER_STATUSES.map((st) => {
                        const isCurrent = order.status === st;
                        return (
                          <Pressable
                            key={st}
                            onPress={() => handleStatusChange(order.order_id, st)}
                            className={`px-2.5 py-1.5 rounded-full ${
                              isCurrent
                                ? st === "Selesai"
                                  ? "bg-success"
                                  : "bg-primary"
                                : "bg-canvas border border-border"
                            }`}
                          >
                            <Text
                              className={`font-label text-[11px] ${
                                isCurrent
                                  ? "text-on-primary"
                                  : "text-text-secondary"
                              }`}
                            >
                              {st}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                </View>
              ))
            )}
          </View>
        ) : null}

        {/* TAB 2: MANAJEMEN TITIK SPASIAL RESTORAN */}
        {!loading && activeTab === "restaurants" ? (
          <View className="gap-3">
            <Pressable
              onPress={() => {
                setRestoLat(
                  String(Number((userLocation.latitude + 0.0018).toFixed(5)))
                );
                setRestoLng(
                  String(Number((userLocation.longitude + 0.0018).toFixed(5)))
                );
                setAddRestoModal(true);
              }}
              className="w-full py-3 px-4 rounded-md bg-primary flex-row items-center justify-center gap-2 active:opacity-90"
            >
              <MaterialIcons
                name="add-location-alt"
                size={19}
                color={COLORS.onPrimary}
              />
              <Text className="font-label-semibold text-[13px] text-on-primary">
                Tambah Restoran GIS Baru
              </Text>
            </Pressable>

            {restaurants.map((resto) => (
              <View
                key={resto.restaurant_id}
                style={CARD_SHADOW}
                className="bg-surface rounded-lg border border-border p-3 flex-row items-center gap-3"
              >
                <Image
                  source={{ uri: resto.foto_url }}
                  className="w-14 h-14 rounded-md bg-canvas"
                  resizeMode="cover"
                />
                <View className="flex-1 gap-0.5">
                  <Text
                    numberOfLines={1}
                    className="font-title text-[14px] text-text-primary"
                  >
                    {resto.nama}
                  </Text>
                  <Text className="font-body text-[12px] text-text-secondary">
                    {resto.kategori} • ★ {resto.rating.toFixed(1)}
                  </Text>
                  <Text className="font-mono text-[11px] text-primary-light">
                    {formatCoordinate(resto.latitude, resto.longitude)} •{" "}
                    {formatDistance(resto.distance_km)}
                  </Text>
                </View>
                <Pressable
                  onPress={() => handleDeleteRestaurant(resto)}
                  hitSlop={8}
                  className="w-9 h-9 rounded-md bg-danger-tint items-center justify-center"
                >
                  <MaterialIcons
                    name="delete-outline"
                    size={19}
                    color={COLORS.danger}
                  />
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}

        {/* TAB 3: MANAJEMEN MENU MAKANAN */}
        {!loading && activeTab === "menus" ? (
          <View className="gap-3">
            <Text className="font-label text-[12px] text-text-secondary">
              Pilih Restoran:
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {restaurants.map((r) => {
                const active = r.restaurant_id === selectedRestoIdForMenu;
                return (
                  <Pressable
                    key={r.restaurant_id}
                    onPress={() => setSelectedRestoIdForMenu(r.restaurant_id)}
                    className={`px-3.5 py-2 rounded-full ${
                      active
                        ? "bg-primary"
                        : "bg-surface border border-border"
                    }`}
                  >
                    <Text
                      className={`font-label text-[12px] ${
                        active ? "text-on-primary" : "text-text-primary"
                      }`}
                    >
                      {r.nama}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Pressable
              onPress={() => setAddMenuModal(true)}
              disabled={!selectedRestoIdForMenu}
              className="w-full py-3 px-4 rounded-md bg-primary flex-row items-center justify-center gap-2 active:opacity-90"
            >
              <MaterialIcons
                name="add-circle-outline"
                size={19}
                color={COLORS.onPrimary}
              />
              <Text className="font-label-semibold text-[13px] text-on-primary">
                Tambah Menu Makanan Baru
              </Text>
            </Pressable>

            <View className="gap-2.5">
              {foodsForSelectedResto.map((food) => (
                <View
                  key={food.food_id}
                  style={CARD_SHADOW}
                  className="bg-surface rounded-lg border border-border p-3 flex-row items-center gap-3"
                >
                  <Image
                    source={{ uri: food.foto_url }}
                    className="w-14 h-14 rounded-md bg-canvas"
                    resizeMode="cover"
                  />
                  <View className="flex-1 gap-0.5">
                    <Text className="font-title text-[14px] text-text-primary">
                      {food.nama_makanan}
                    </Text>
                    <Text
                      numberOfLines={1}
                      className="font-body text-[12px] text-text-secondary"
                    >
                      {food.deskripsi}
                    </Text>
                    <Text className="font-metric text-[14px] text-primary">
                      {formatRupiah(food.harga)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>

      {/* MODAL TAMBAH RESTORAN GIS */}
      <Modal
        visible={addRestoModal}
        transparent
        animationType="slide"
        onRequestClose={() => setAddRestoModal(false)}
      >
        <View className="flex-1 bg-black/45 justify-end">
          <View className="bg-surface rounded-t-xl p-5 max-h-[88%]">
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ gap: 12 }}
            >
              <View className="flex-row items-center justify-between">
                <Text className="font-title-bold text-[17px] text-text-primary">
                  Tambah Titik Restoran GIS
                </Text>
                <Pressable onPress={() => setAddRestoModal(false)}>
                  <MaterialIcons
                    name="close"
                    size={22}
                    color={COLORS.textSecondary}
                  />
                </Pressable>
              </View>

              <View className="gap-1">
                <Text className="font-label text-[12px] text-text-primary">
                  Nama Restoran
                </Text>
                <TextInput
                  value={restoNama}
                  onChangeText={setRestoNama}
                  placeholder="Contoh: Soto Sokaraja Kampus"
                  placeholderTextColor={COLORS.textMuted}
                  className="px-3 py-2.5 rounded-md bg-canvas border border-border font-body text-[13px] text-text-primary"
                />
              </View>

              <View className="gap-1.5">
                <Text className="font-label text-[12px] text-text-primary">
                  Kategori
                </Text>
                <View className="flex-row flex-wrap gap-1.5">
                  {CONCRETE_CATEGORIES.map((cat) => {
                    const active = restoKategori === cat;
                    return (
                      <Pressable
                        key={cat}
                        onPress={() => setRestoKategori(cat)}
                        className={`px-3 py-1.5 rounded-full ${
                          active
                            ? "bg-primary"
                            : "bg-canvas border border-border"
                        }`}
                      >
                        <Text
                          className={`font-label text-[11px] ${
                            active ? "text-on-primary" : "text-text-primary"
                          }`}
                        >
                          {cat}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View className="gap-1">
                <Text className="font-label text-[12px] text-text-primary">
                  Alamat
                </Text>
                <TextInput
                  value={restoAlamat}
                  onChangeText={setRestoAlamat}
                  placeholder="Contoh: Jl. Kampus Selatan No. 9"
                  placeholderTextColor={COLORS.textMuted}
                  className="px-3 py-2.5 rounded-md bg-canvas border border-border font-body text-[13px] text-text-primary"
                />
              </View>

              <View className="flex-row gap-2.5">
                <View className="flex-1 gap-1">
                  <Text className="font-label text-[12px] text-text-primary">
                    Jam Buka
                  </Text>
                  <TextInput
                    value={restoJamBuka}
                    onChangeText={setRestoJamBuka}
                    className="px-3 py-2.5 rounded-md bg-canvas border border-border font-body text-[13px] text-text-primary"
                  />
                </View>
                <View className="w-24 gap-1">
                  <Text className="font-label text-[12px] text-text-primary">
                    Rating
                  </Text>
                  <TextInput
                    value={restoRating}
                    onChangeText={setRestoRating}
                    keyboardType="decimal-pad"
                    className="px-3 py-2.5 rounded-md bg-canvas border border-border font-body text-[13px] text-text-primary"
                  />
                </View>
              </View>

              <View className="gap-2 p-3 rounded-md bg-primary-tint/50 border border-border">
                <View className="flex-row items-center justify-between">
                  <Text className="font-label-semibold text-[12px] text-primary">
                    Koordinat Geografis (WGS84)
                  </Text>
                  <Pressable
                    onPress={handleUseCurrentGpsForResto}
                    disabled={fetchingGps}
                    className="flex-row items-center gap-1 px-2.5 py-1 rounded-full bg-surface border border-border"
                  >
                    <MaterialIcons
                      name="my-location"
                      size={14}
                      color={COLORS.primary}
                    />
                    <Text className="font-label text-[11px] text-primary">
                      {fetchingGps ? "Mengambil..." : "Ambil GPS HP"}
                    </Text>
                  </Pressable>
                </View>

                <View className="flex-row gap-2.5">
                  <View className="flex-1 gap-1">
                    <Text className="font-label text-[11px] text-text-secondary">
                      Latitude
                    </Text>
                    <TextInput
                      value={restoLat}
                      onChangeText={setRestoLat}
                      keyboardType="numbers-and-punctuation"
                      className="px-3 py-2 rounded-md bg-surface border border-border font-mono text-[12px] text-text-primary"
                    />
                  </View>
                  <View className="flex-1 gap-1">
                    <Text className="font-label text-[11px] text-text-secondary">
                      Longitude
                    </Text>
                    <TextInput
                      value={restoLng}
                      onChangeText={setRestoLng}
                      keyboardType="numbers-and-punctuation"
                      className="px-3 py-2 rounded-md bg-surface border border-border font-mono text-[12px] text-text-primary"
                    />
                  </View>
                </View>
              </View>

              <Pressable
                onPress={handleSaveRestaurant}
                className="w-full py-3.5 rounded-md bg-primary items-center mt-1"
              >
                <Text className="font-label-semibold text-[14px] text-on-primary">
                  Simpan Restoran ke Database
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MODAL TAMBAH MENU */}
      <Modal
        visible={addMenuModal}
        transparent
        animationType="slide"
        onRequestClose={() => setAddMenuModal(false)}
      >
        <View className="flex-1 bg-black/45 justify-end">
          <View className="bg-surface rounded-t-xl p-5 gap-3.5">
            <View className="flex-row items-center justify-between">
              <Text className="font-title-bold text-[17px] text-text-primary">
                Tambah Menu Makanan
              </Text>
              <Pressable onPress={() => setAddMenuModal(false)}>
                <MaterialIcons
                  name="close"
                  size={22}
                  color={COLORS.textSecondary}
                />
              </Pressable>
            </View>

            <View className="gap-1">
              <Text className="font-label text-[12px] text-text-primary">
                Nama Makanan / Minuman
              </Text>
              <TextInput
                value={menuNama}
                onChangeText={setMenuNama}
                placeholder="Contoh: Nasi Goreng Spesial Kampus"
                placeholderTextColor={COLORS.textMuted}
                className="px-3 py-2.5 rounded-md bg-canvas border border-border font-body text-[13px] text-text-primary"
              />
            </View>

            <View className="gap-1">
              <Text className="font-label text-[12px] text-text-primary">
                Deskripsi Singkat
              </Text>
              <TextInput
                value={menuDeskripsi}
                onChangeText={setMenuDeskripsi}
                placeholder="Nasi goreng bumbu rempah dengan telur mata sapi..."
                placeholderTextColor={COLORS.textMuted}
                className="px-3 py-2.5 rounded-md bg-canvas border border-border font-body text-[13px] text-text-primary"
              />
            </View>

            <View className="gap-1">
              <Text className="font-label text-[12px] text-text-primary">
                Harga (Rp)
              </Text>
              <TextInput
                value={menuHarga}
                onChangeText={setMenuHarga}
                placeholder="18000"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="number-pad"
                className="px-3 py-2.5 rounded-md bg-canvas border border-border font-body text-[13px] text-text-primary"
              />
            </View>

            <Pressable
              onPress={handleSaveMenu}
              className="w-full py-3.5 rounded-md bg-primary items-center mt-1"
            >
              <Text className="font-label-semibold text-[14px] text-on-primary">
                Simpan Menu Baru
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
