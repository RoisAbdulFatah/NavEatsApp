import { MaterialIcons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import { getFoodsByRestaurant } from "@/db/database";
import { CARD_SHADOW, COLORS } from "@/theme/tokens";
import type { Food } from "@/types/models";
import { formatCoordinate, formatDistance, formatRupiah } from "@/utils/gis";

export default function RestaurantDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const restaurantId = Number(id);

  const {
    restaurants,
    cartCount,
    cartSubtotal,
    addToCart,
    updateCartQty,
    getFoodQtyInCart,
  } = useApp();

  const restaurant = useMemo(
    () => restaurants.find((r) => r.restaurant_id === restaurantId) ?? null,
    [restaurants, restaurantId]
  );

  const [foods, setFoods] = useState<Food[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      if (Number.isNaN(restaurantId)) return;
      setLoading(true);
      const list = await getFoodsByRestaurant(restaurantId);
      if (active) {
        setFoods(list);
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [restaurantId]);

  const handleAdd = (food: Food) => {
    if (!restaurant) return;
    const { switchedRestaurant } = addToCart(food, restaurant);
    if (switchedRestaurant) {
      Alert.alert(
        "Keranjang Diperbarui",
        `Keranjang sebelumnya diganti dengan pesanan dari ${restaurant.nama}.`
      );
    }
  };

  if (!restaurant) {
    return (
      <View className="flex-1 bg-canvas items-center justify-center p-6 gap-3">
        <Text className="font-title text-[16px] text-text-primary">
          Restoran tidak ditemukan
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="px-4 py-2.5 rounded-md bg-primary"
        >
          <Text className="font-label-semibold text-[13px] text-on-primary">
            Kembali
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-canvas">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: cartCount > 0 ? 104 : 32 }}
      >
        {/* Top Hero Banner */}
        <View className="relative w-full h-[215px] bg-primary">
          <Image
            source={{ uri: restaurant.foto_url }}
            className="w-full h-full"
            resizeMode="cover"
          />
          <Pressable
            onPress={() => router.back()}
            style={{
              top: insets.top + 10,
              ...CARD_SHADOW,
            }}
            className="absolute left-4 w-10 h-10 rounded-full bg-surface border border-border items-center justify-center active:bg-primary-tint"
          >
            <MaterialIcons
              name="arrow-back"
              size={20}
              color={COLORS.primary}
            />
          </Pressable>
        </View>

        {/* Overlapping Restaurant Info Card */}
        <View
          style={CARD_SHADOW}
          className="-mt-5 bg-surface rounded-t-xl border-b border-border px-4 pt-4 pb-5 gap-3.5"
        >
          <View className="flex-row items-start justify-between gap-2">
            <View className="flex-1 gap-1">
              <Text className="font-headline text-[22px] leading-7 text-text-primary tracking-[-0.3px]">
                {restaurant.nama}
              </Text>
              <Text className="font-body text-[13px] text-text-secondary">
                {restaurant.kategori} • {restaurant.alamat}
              </Text>
            </View>

            <View className="flex-row items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-tint">
              <View className="w-1.5 h-1.5 rounded-full bg-success" />
              <Text className="font-label-semibold text-[11px] text-on-success-tint">
                Buka
              </Text>
            </View>
          </View>

          {/* GIS Coordinate Chip */}
          <View className="flex-row items-center">
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/(tabs)/map",
                  params: { focusId: String(restaurant.restaurant_id) },
                })
              }
              className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-tint active:opacity-80"
            >
              <MaterialIcons
                name="my-location"
                size={15}
                color={COLORS.primary}
              />
              <Text className="font-mono text-[11px] text-primary">
                {formatCoordinate(restaurant.latitude, restaurant.longitude)}
              </Text>
              <Text className="font-label-semibold text-[11px] text-primary underline ml-1">
                Lihat Peta
              </Text>
            </Pressable>
          </View>

          {/* 3-Column Metrics Strip */}
          <View className="flex-row border border-border rounded-md py-2.5 bg-canvas">
            <View className="flex-1 items-center px-2">
              <View className="flex-row items-center gap-1">
                <MaterialIcons
                  name="star"
                  size={15}
                  color={COLORS.accentWarm}
                />
                <Text className="font-metric text-[15px] text-primary">
                  {restaurant.rating.toFixed(1)}
                </Text>
              </View>
              <Text className="font-label text-[11px] text-text-secondary mt-0.5">
                Rating
              </Text>
            </View>

            <View className="flex-1 items-center px-2 border-x border-border">
              <Text className="font-metric text-[15px] text-primary">
                {formatDistance(restaurant.distance_km)}
              </Text>
              <Text className="font-label text-[11px] text-text-secondary mt-0.5">
                Jarak GIS
              </Text>
            </View>

            <View className="flex-1 items-center px-2">
              <Text className="font-metric text-[15px] text-primary">
                {restaurant.estimated_minutes} mnt
              </Text>
              <Text className="font-label text-[11px] text-text-secondary mt-0.5">
                Estimasi
              </Text>
            </View>
          </View>
        </View>

        {/* Menu List */}
        <View className="px-4 pt-4 gap-3">
          <Text className="font-title text-[16px] text-text-primary">
            Daftar Menu ({foods.length})
          </Text>

          {loading ? (
            <View className="py-8 items-center">
              <ActivityIndicator color={COLORS.primary} />
            </View>
          ) : (
            foods.map((food) => {
              const qty = getFoodQtyInCart(food.food_id);
              return (
                <View
                  key={food.food_id}
                  style={CARD_SHADOW}
                  className="bg-surface rounded-lg border border-border p-3 flex-row items-center justify-between gap-3"
                >
                  <View className="flex-1 gap-1">
                    <Text className="font-title text-[15px] text-text-primary">
                      {food.nama_makanan}
                    </Text>
                    <Text
                      numberOfLines={2}
                      className="font-body text-[13px] leading-[18px] text-text-secondary"
                    >
                      {food.deskripsi}
                    </Text>
                    <Text className="font-metric text-[15px] text-primary pt-1">
                      {formatRupiah(food.harga)}
                    </Text>
                  </View>

                  <View className="items-center gap-2">
                    <Image
                      source={{ uri: food.foto_url }}
                      className="w-[84px] h-[84px] rounded-md bg-canvas"
                      resizeMode="cover"
                    />
                    {qty > 0 ? (
                      <View className="w-[84px] flex-row items-center justify-between px-2 py-1 rounded-md bg-primary">
                        <Pressable
                          onPress={() => updateCartQty(food.food_id, -1)}
                          hitSlop={6}
                          className="w-5 h-5 items-center justify-center"
                        >
                          <MaterialIcons
                            name="remove"
                            size={15}
                            color={COLORS.onPrimary}
                          />
                        </Pressable>
                        <Text className="font-label-semibold text-[12px] text-on-primary">
                          {qty}
                        </Text>
                        <Pressable
                          onPress={() => updateCartQty(food.food_id, 1)}
                          hitSlop={6}
                          className="w-5 h-5 items-center justify-center"
                        >
                          <MaterialIcons
                            name="add"
                            size={15}
                            color={COLORS.onPrimary}
                          />
                        </Pressable>
                      </View>
                    ) : (
                      <Pressable
                        onPress={() => handleAdd(food)}
                        className="w-[84px] flex-row items-center justify-center gap-1 py-1 rounded-md bg-surface border border-primary active:bg-primary-tint"
                      >
                        <MaterialIcons
                          name="add"
                          size={15}
                          color={COLORS.primary}
                        />
                        <Text className="font-label-semibold text-[12px] text-primary">
                          Tambah
                        </Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* Sticky Floating Cart Bar */}
      {cartCount > 0 ? (
        <View
          style={{ bottom: Math.max(insets.bottom, 12) + 4 }}
          className="absolute left-4 right-4"
        >
          <Pressable
            onPress={() => router.push("/cart")}
            style={{
              shadowColor: COLORS.primary,
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.24,
              shadowRadius: 16,
              elevation: 8,
            }}
            className="w-full bg-primary rounded-[14px] px-4 py-3.5 flex-row items-center justify-between active:opacity-95"
          >
            <View className="flex-row items-center gap-2">
              <MaterialIcons
                name="shopping-bag"
                size={20}
                color={COLORS.onPrimary}
              />
              <Text className="font-label-semibold text-[14px] text-on-primary">
                {cartCount} Item • {formatRupiah(cartSubtotal)}
              </Text>
            </View>
            <View className="flex-row items-center gap-1">
              <Text className="font-label-semibold text-[14px] text-on-primary">
                Lihat Keranjang
              </Text>
              <MaterialIcons
                name="arrow-forward"
                size={18}
                color={COLORS.onPrimary}
              />
            </View>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
