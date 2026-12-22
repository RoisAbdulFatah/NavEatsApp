import { MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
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
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { CAMPUS_PRESETS, PRICING_CONFIG } from "@/config/campus";
import { useApp } from "@/context/AppContext";
import { createOrder } from "@/db/database";
import { CARD_SHADOW, COLORS } from "@/theme/tokens";
import type { PaymentMethod } from "@/types/models";
import {
  calculateDeliveryFee,
  calculateHaversineKm,
  estimateRoadDistanceKm,
  formatCoordinate,
  formatDistance,
  formatRupiah,
} from "@/utils/gis";

const PAYMENT_METHODS: {
  id: PaymentMethod;
  subtitle: string;
  icon: keyof typeof MaterialIcons.glyphMap;
}[] = [
  {
    id: "QRIS (Simulasi)",
    subtitle: "Konfirmasi instan",
    icon: "qr-code-2",
  },
  {
    id: "E-Wallet (Simulasi)",
    subtitle: "Saldo demo tersedia",
    icon: "account-balance-wallet",
  },
  {
    id: "Tunai di Tempat (COD)",
    subtitle: "Bayar langsung ke kurir",
    icon: "payments",
  },
];

export default function CartScreen() {
  const insets = useSafeAreaInsets();
  const {
    user,
    cart,
    cartCount,
    cartSubtotal,
    cartRestaurant,
    userLocation,
    locationLabel,
    locationSource,
    updateCampusConfig,
    updateCartQty,
    removeFromCart,
    clearCart,
  } = useApp();

  const [selectedPayment, setSelectedPayment] =
    useState<PaymentMethod>("QRIS (Simulasi)");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);

  const deliveryMetrics = useMemo(() => {
    if (!cartRestaurant) {
      return { straightKm: 0, routeKm: 0, deliveryFee: 0 };
    }
    const straightKm = calculateHaversineKm(
      userLocation.latitude,
      userLocation.longitude,
      cartRestaurant.latitude,
      cartRestaurant.longitude
    );
    const routeKm = estimateRoadDistanceKm(straightKm);
    const deliveryFee = calculateDeliveryFee(routeKm);
    return { straightKm, routeKm, deliveryFee };
  }, [cartRestaurant, userLocation]);

  const serviceFee = cart.length > 0 ? PRICING_CONFIG.serviceFee : 0;
  const grandTotal = cartSubtotal + deliveryMetrics.deliveryFee + serviceFee;

  const handleCheckout = async () => {
    if (!user || !cartRestaurant || cart.length === 0) return;

    setSubmitting(true);
    try {
      const res = await createOrder({
        userId: user.user_id,
        restaurantId: cartRestaurant.restaurant_id,
        items: cart,
        alamatPengiriman: locationLabel,
        tujuanLat: userLocation.latitude,
        tujuanLng: userLocation.longitude,
        jarakKm: deliveryMetrics.routeKm,
        ongkir: deliveryMetrics.deliveryFee,
        metodeBayar: selectedPayment,
        catatan: note,
      });

      if (!res.orderId) {
        Alert.alert(
          "Gagal Membuat Pesanan",
          res.error ?? "Server PHP belum terjangkau. Periksa koneksi."
        );
        return;
      }

      clearCart();
      router.replace({
        pathname: "/tracking/[id]",
        params: { id: String(res.orderId) },
      });
    } catch {
      Alert.alert("Gagal", "Terjadi kendala saat menyimpan pesanan.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      {/* Top App Bar */}
      <View className="bg-surface border-b border-border px-4 py-3 flex-row items-center gap-3">
        <Pressable
          onPress={() => router.back()}
          className="w-9 h-9 rounded-full bg-surface border border-border items-center justify-center active:bg-primary-tint"
        >
          <MaterialIcons name="arrow-back" size={20} color={COLORS.primary} />
        </Pressable>
        <Text className="font-title-bold text-[18px] text-text-primary">
          Keranjang &amp; Pesanan
        </Text>
      </View>

      {cart.length === 0 ? (
        <View className="flex-1 bg-canvas items-center justify-center px-6 gap-3">
          <View className="w-16 h-16 rounded-full bg-primary-tint items-center justify-center">
            <MaterialIcons
              name="shopping-bag"
              size={30}
              color={COLORS.primary}
            />
          </View>
          <Text className="font-title-bold text-[17px] text-text-primary">
            Keranjang Masih Kosong
          </Text>
          <Text className="font-body text-[13px] text-text-secondary text-center">
            Pilih restoran terdekat di sekitar kampus dan tambahkan menu
            favoritmu terlebih dahulu.
          </Text>
          <Pressable
            onPress={() => router.replace("/(tabs)")}
            className="mt-2 px-5 py-3 rounded-md bg-primary"
          >
            <Text className="font-label-semibold text-[14px] text-on-primary">
              Jelajahi Restoran
            </Text>
          </Pressable>
        </View>
      ) : (
        <>
          <ScrollView
            className="flex-1 bg-canvas"
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 16,
              paddingBottom: 110,
              gap: 16,
            }}
            showsVerticalScrollIndicator={false}
          >
            {/* Section 1: Delivery Location GIS Card */}
            <View
              style={CARD_SHADOW}
              className="bg-surface rounded-lg border border-border p-4 gap-3"
            >
              <View className="flex-row items-center justify-between">
                <Text className="font-title text-[16px] text-text-primary">
                  Alamat Pengiriman
                </Text>
                <Pressable onPress={() => setLocationModalOpen(true)}>
                  <Text className="font-label-semibold text-[12px] text-primary-light">
                    Ubah Titik
                  </Text>
                </Pressable>
              </View>

              <View className="flex-row items-start gap-3">
                <View className="w-11 h-11 rounded-md bg-primary-tint items-center justify-center">
                  <MaterialIcons
                    name="location-on"
                    size={22}
                    color={COLORS.primary}
                  />
                </View>
                <View className="flex-1 gap-0.5">
                  <Text className="font-title text-[15px] text-text-primary">
                    {locationLabel}
                  </Text>
                  <Text className="font-mono text-[11px] text-text-secondary">
                    {formatCoordinate(
                      userLocation.latitude,
                      userLocation.longitude
                    )}{" "}
                    • {locationSource === "gps" ? "GPS Akurat" : "Titik Kampus"}
                  </Text>
                </View>
              </View>

              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="Catatan patokan (mis. Gedung F Lt. 2)..."
                placeholderTextColor={COLORS.textMuted}
                className="w-full px-3 py-2.5 rounded-md bg-canvas border border-border font-body text-[13px] text-text-primary"
              />
            </View>

            {/* Section 2: Order Items Card */}
            <View
              style={CARD_SHADOW}
              className="bg-surface rounded-lg border border-border p-4 gap-3"
            >
              <View className="flex-row items-center justify-between border-b border-border pb-2.5">
                <Text className="font-title text-[16px] text-text-primary">
                  {cartRestaurant?.nama}
                </Text>
                <Text className="font-label text-[11px] text-text-secondary">
                  {cartCount} Item
                </Text>
              </View>

              {cart.map((item, idx) => (
                <View
                  key={item.food.food_id}
                  className={`flex-row items-center gap-3 ${
                    idx > 0 ? "pt-3 border-t border-border" : ""
                  }`}
                >
                  <Image
                    source={{ uri: item.food.foto_url }}
                    className="w-14 h-14 rounded-md bg-canvas"
                    resizeMode="cover"
                  />
                  <View className="flex-1 gap-0.5">
                    <Text
                      numberOfLines={1}
                      className="font-title text-[14px] text-text-primary"
                    >
                      {item.food.nama_makanan}
                    </Text>
                    <Text className="font-metric text-[14px] text-primary">
                      {formatRupiah(item.food.harga)}
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-1.5">
                    <View className="flex-row items-center gap-2 px-2 py-1 rounded-md bg-canvas border border-border">
                      <Pressable
                        onPress={() => updateCartQty(item.food.food_id, -1)}
                        hitSlop={6}
                      >
                        <MaterialIcons
                          name="remove"
                          size={15}
                          color={COLORS.primary}
                        />
                      </Pressable>
                      <Text className="font-label-semibold text-[12px] text-text-primary">
                        {item.quantity}
                      </Text>
                      <Pressable
                        onPress={() => updateCartQty(item.food.food_id, 1)}
                        hitSlop={6}
                      >
                        <MaterialIcons
                          name="add"
                          size={15}
                          color={COLORS.primary}
                        />
                      </Pressable>
                    </View>
                    <Pressable
                      onPress={() => removeFromCart(item.food.food_id)}
                      hitSlop={6}
                      className="p-1"
                    >
                      <MaterialIcons
                        name="delete-outline"
                        size={19}
                        color={COLORS.danger}
                      />
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>

            {/* Section 3: Simulated Payment Method */}
            <View
              style={CARD_SHADOW}
              className="bg-surface rounded-lg border border-border p-4 gap-3"
            >
              <Text className="font-title text-[16px] text-text-primary">
                Metode Pembayaran
              </Text>

              <View className="gap-2">
                {PAYMENT_METHODS.map((method) => {
                  const selected = selectedPayment === method.id;
                  return (
                    <Pressable
                      key={method.id}
                      onPress={() => setSelectedPayment(method.id)}
                      className={`w-full p-3 rounded-md flex-row items-center justify-between ${
                        selected
                          ? "border-2 border-primary bg-primary-tint/50"
                          : "border border-border bg-surface"
                      }`}
                    >
                      <View className="flex-row items-center gap-3">
                        <MaterialIcons
                          name={method.icon}
                          size={20}
                          color={
                            selected ? COLORS.primary : COLORS.textSecondary
                          }
                        />
                        <View>
                          <Text className="font-title text-[14px] text-text-primary">
                            {method.id}
                          </Text>
                          <Text className="font-label text-[11px] text-text-secondary">
                            {method.subtitle}
                          </Text>
                        </View>
                      </View>
                      <View
                        className={`w-4 h-4 rounded-full bg-surface ${
                          selected
                            ? "border-[4px] border-primary"
                            : "border border-outline"
                        }`}
                      />
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Section 4: Payment Summary */}
            <View
              style={CARD_SHADOW}
              className="bg-surface rounded-lg border border-border p-4 gap-2"
            >
              <Text className="font-title text-[16px] text-text-primary mb-1">
                Ringkasan Pembayaran
              </Text>
              <View className="flex-row justify-between">
                <Text className="font-body text-[13px] text-text-secondary">
                  Subtotal Makanan
                </Text>
                <Text className="font-body text-[13px] text-text-primary">
                  {formatRupiah(cartSubtotal)}
                </Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="font-body text-[13px] text-text-secondary">
                  Ongkos Kirim ({formatDistance(deliveryMetrics.routeKm)})
                </Text>
                <Text className="font-body text-[13px] text-text-primary">
                  {formatRupiah(deliveryMetrics.deliveryFee)}
                </Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="font-body text-[13px] text-text-secondary">
                  Biaya Layanan
                </Text>
                <Text className="font-body text-[13px] text-text-primary">
                  {formatRupiah(serviceFee)}
                </Text>
              </View>
              <View className="border-t border-border my-1" />
              <View className="flex-row justify-between items-center">
                <Text className="font-title text-[16px] text-text-primary">
                  Total Pembayaran
                </Text>
                <Text className="font-headline text-[18px] text-primary">
                  {formatRupiah(grandTotal)}
                </Text>
              </View>
            </View>
          </ScrollView>

          {/* Sticky Bottom CTA */}
          <View
            style={{ paddingBottom: Math.max(insets.bottom, 12) }}
            className="bg-surface border-t border-border px-4 pt-3"
          >
            <Pressable
              onPress={handleCheckout}
              disabled={submitting}
              className="w-full py-3.5 px-4 rounded-md bg-primary items-center justify-center active:opacity-90"
            >
              {submitting ? (
                <ActivityIndicator color={COLORS.onPrimary} />
              ) : (
                <Text className="font-label-semibold text-[14px] text-on-primary">
                  Pesan &amp; Bayar Sekarang • {formatRupiah(grandTotal)}
                </Text>
              )}
            </Pressable>
          </View>
        </>
      )}

      {/* Modal Ubah Titik Pengiriman — Hanya 2 Pilihan Koordinat */}
      <Modal
        visible={locationModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setLocationModalOpen(false)}
      >
        <View className="flex-1 bg-black/40 justify-end">
          <View className="bg-surface rounded-t-xl p-5 gap-3.5">
            <View className="flex-row items-center justify-between">
              <Text className="font-title-bold text-[17px] text-text-primary">
                Pilih Titik Pengiriman
              </Text>
              <Pressable onPress={() => setLocationModalOpen(false)}>
                <MaterialIcons
                  name="close"
                  size={22}
                  color={COLORS.textSecondary}
                />
              </Pressable>
            </View>

            <Text className="font-label text-[12px] text-text-secondary">
              Pilih titik koordinat tujuan pengiriman:
            </Text>

            {CAMPUS_PRESETS.map((preset) => (
              <Pressable
                key={preset.name}
                onPress={async () => {
                  await updateCampusConfig(preset);
                  setLocationModalOpen(false);
                }}
                className="p-3.5 rounded-md bg-canvas border border-border flex-row items-center justify-between"
              >
                <View className="flex-row items-center gap-3 flex-1 pr-2">
                  <View className="w-9 h-9 rounded-full bg-primary-tint items-center justify-center">
                    <MaterialIcons
                      name={preset.name === "Rumah" ? "home" : "school"}
                      size={18}
                      color={COLORS.primary}
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="font-title text-[14px] text-text-primary">
                      {preset.name}
                    </Text>
                    <Text className="font-body text-[12px] text-text-secondary">
                      {preset.address}
                    </Text>
                    <Text className="font-mono text-[11px] text-primary-light mt-0.5">
                      {formatCoordinate(preset.latitude, preset.longitude)}
                    </Text>
                  </View>
                </View>
                <MaterialIcons
                  name="chevron-right"
                  size={20}
                  color={COLORS.textSecondary}
                />
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
