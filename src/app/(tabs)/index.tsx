import { MaterialIcons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";

import { CAMPUS_PRESETS, FOOD_CATEGORIES } from "@/config/campus";
import { useApp } from "@/context/AppContext";
import { searchRestaurantIdsByFoodQuery } from "@/db/database";
import { CARD_SHADOW, COLORS } from "@/theme/tokens";
import type { FoodCategory } from "@/types/models";
import { formatCoordinate, formatDistance } from "@/utils/gis";

export default function HomeScreen() {
  const {
    restaurants,
    campusConfig,
    locationLabel,
    updateCampusConfig,
    reloadRestaurants,
    cartCount,
  } = useApp();

  const [selectedCategory, setSelectedCategory] =
    useState<FoodCategory>("Semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [matchedIds, setMatchedIds] = useState<number[] | null>(null);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      reloadRestaurants();
    }, [reloadRestaurants])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await reloadRestaurants();
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let active = true;
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setMatchedIds(null);
      return;
    }
    const timer = setTimeout(async () => {
      const ids = await searchRestaurantIdsByFoodQuery(trimmed);
      if (active) setMatchedIds(ids);
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const filteredRestaurants = useMemo(() => {
    return restaurants.filter((r) => {
      const matchesCat =
        selectedCategory === "Semua" || r.kategori === selectedCategory;
      const matchesQuery =
        matchedIds === null || matchedIds.includes(r.restaurant_id);
      return matchesCat && matchesQuery;
    });
  }, [restaurants, selectedCategory, matchedIds]);

  const recommendedRestaurants = useMemo(() => {
    return [...filteredRestaurants]
      .sort((a, b) => b.recommendation_score - a.recommendation_score)
      .slice(0, 4);
  }, [filteredRestaurants]);

  const within5KmCount = useMemo(
    () => restaurants.filter((r) => r.distance_km <= 5).length,
    [restaurants]
  );

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      {/* Sticky Top Header */}
      <View className="bg-surface border-b border-border px-4 py-3 flex-row items-center justify-between gap-3">
        <Pressable
          onPress={() => setLocationModalOpen(true)}
          className="flex-row items-center gap-2 flex-1"
        >
          <View className="w-9 h-9 rounded-full bg-primary-tint items-center justify-center">
            <MaterialIcons
              name="location-on"
              size={20}
              color={COLORS.primary}
            />
          </View>
          <View className="flex-1">
            <Text className="font-label text-[11px] text-text-secondary">
              Lokasi Kamu • Bandung
            </Text>
            <View className="flex-row items-center gap-0.5">
              <Text
                numberOfLines={1}
                className="font-title text-[15px] text-text-primary shrink"
              >
                {locationLabel}
              </Text>
              <MaterialIcons
                name="expand-more"
                size={18}
                color={COLORS.primary}
              />
            </View>
          </View>
        </Pressable>

        <Pressable
          onPress={() => router.push("/cart")}
          className="relative w-10 h-10 rounded-full bg-canvas border border-border items-center justify-center active:bg-primary-tint"
        >
          <MaterialIcons
            name="shopping-bag"
            size={20}
            color={COLORS.primary}
          />
          {cartCount > 0 ? (
            <View className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5 rounded-full bg-primary border-2 border-surface items-center justify-center">
              <Text className="font-label text-[10px] text-on-primary">
                {cartCount}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      {/* Scrollable Body */}
      <ScrollView
        className="flex-1 bg-canvas"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 28,
          gap: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Search Bar */}
        <View
          style={CARD_SHADOW}
          className="flex-row items-center rounded-full bg-surface border border-border px-3.5"
        >
          <MaterialIcons
            name="search"
            size={20}
            color={COLORS.textSecondary}
          />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Cari nasi ayam, mie, atau nama resto..."
            placeholderTextColor={COLORS.textMuted}
            className="flex-1 py-3 px-2.5 font-body text-[13px] text-text-primary"
          />
          {searchQuery.length > 0 ? (
            <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
              <MaterialIcons
                name="close"
                size={18}
                color={COLORS.textSecondary}
              />
            </Pressable>
          ) : null}
        </View>

        {/* Hero GIS Info Card */}
        <View
          style={CARD_SHADOW}
          className="relative overflow-hidden rounded-lg bg-primary p-4"
        >
          <View
            pointerEvents="none"
            style={{ position: "absolute", right: 0, top: 0, bottom: 0 }}
          >
            <Svg width={160} height={140} viewBox="0 0 160 140" fill="none">
              <Circle
                cx={115}
                cy={70}
                r={24}
                stroke="white"
                strokeOpacity={0.16}
                strokeWidth={1.5}
                strokeDasharray="4 4"
              />
              <Circle
                cx={115}
                cy={70}
                r={46}
                stroke="white"
                strokeOpacity={0.16}
                strokeWidth={1.5}
                strokeDasharray="4 4"
              />
              <Circle
                cx={115}
                cy={70}
                r={68}
                stroke="white"
                strokeOpacity={0.16}
                strokeWidth={1.5}
              />
              <Circle cx={115} cy={70} r={5} fill="white" fillOpacity={0.25} />
            </Svg>
          </View>

          <View className="gap-2 max-w-[240px]">
            <Text className="font-headline text-[18px] leading-6 text-on-primary">
              Lapar di Sekitar Kampus?
            </Text>
            <Text className="font-body text-[13px] leading-[19px] text-primary-tint">
              {within5KmCount} restoran terverifikasi dalam radius 5 km
            </Text>
            <Pressable
              onPress={() => router.push("/(tabs)/map")}
              className="mt-1 self-start flex-row items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface active:bg-primary-tint"
            >
              <MaterialIcons name="explore" size={16} color={COLORS.primary} />
              <Text className="font-label-semibold text-[12px] text-primary">
                Buka Peta GIS
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Category Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {FOOD_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <Pressable
                key={category}
                onPress={() => setSelectedCategory(category)}
                className={`px-4 py-2 rounded-full ${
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
                  {category}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Section: Rekomendasi Terbaik */}
        {recommendedRestaurants.length > 0 ? (
          <View className="gap-3">
            <View className="flex-row items-center justify-between">
              <Text className="font-title text-[16px] text-text-primary">
                Rekomendasi Terbaik
              </Text>
              <Text className="font-label text-[12px] text-primary-light">
                Terdekat &amp; Rating
              </Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 12 }}
            >
              {recommendedRestaurants.map((resto) => (
                <Pressable
                  key={resto.restaurant_id}
                  onPress={() =>
                    router.push({
                      pathname: "/restaurant/[id]",
                      params: { id: String(resto.restaurant_id) },
                    })
                  }
                  style={CARD_SHADOW}
                  className="w-[236px] bg-surface rounded-lg border border-border overflow-hidden active:opacity-95"
                >
                  <View className="relative w-full h-[142px] bg-canvas">
                    <Image
                      source={{ uri: resto.foto_url }}
                      className="w-full h-full"
                      resizeMode="cover"
                    />
                    <View className="absolute top-2.5 right-2.5 flex-row items-center gap-1 px-2 py-0.5 rounded-full bg-surface border border-border">
                      <MaterialIcons
                        name="star"
                        size={14}
                        color={COLORS.accentWarm}
                      />
                      <Text className="font-label-semibold text-[12px] text-text-primary">
                        {resto.rating.toFixed(1)}
                      </Text>
                    </View>
                  </View>

                  <View className="p-3 gap-1">
                    <Text
                      numberOfLines={1}
                      className="font-title text-[15px] text-text-primary"
                    >
                      {resto.nama}
                    </Text>
                    <Text
                      numberOfLines={1}
                      className="font-body text-[13px] text-text-secondary"
                    >
                      {resto.kategori} • {resto.jam_buka}
                    </Text>
                    <View className="flex-row items-center gap-1.5 pt-1">
                      <MaterialIcons
                        name="near-me"
                        size={14}
                        color={COLORS.primaryLight}
                      />
                      <Text className="font-label text-[12px] text-primary-light">
                        {formatDistance(resto.distance_km)} •{" "}
                        {resto.estimated_minutes} mnt
                      </Text>
                    </View>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* Section: Restoran Terdekat */}
        <View className="gap-3">
          <View className="flex-row items-center justify-between">
            <Text className="font-title text-[16px] text-text-primary">
              Restoran Terdekat ({filteredRestaurants.length})
            </Text>
            <Pressable onPress={() => router.push("/(tabs)/map")}>
              <Text className="font-label-semibold text-[12px] text-primary-light">
                Lihat di Peta
              </Text>
            </Pressable>
          </View>

          {filteredRestaurants.length === 0 ? (
            <View className="bg-surface rounded-lg border border-border p-6 items-center gap-2">
              <MaterialIcons
                name="search-off"
                size={32}
                color={COLORS.textMuted}
              />
              <Text className="font-title text-[15px] text-text-primary">
                Restoran tidak ditemukan
              </Text>
              <Text className="font-body text-[13px] text-text-secondary text-center">
                Coba ubah kata kunci pencarian atau pilih kategori &quot;Semua&quot;.
              </Text>
            </View>
          ) : (
            <View className="gap-3">
              {filteredRestaurants.map((resto) => (
                <Pressable
                  key={resto.restaurant_id}
                  onPress={() =>
                    router.push({
                      pathname: "/restaurant/[id]",
                      params: { id: String(resto.restaurant_id) },
                    })
                  }
                  style={CARD_SHADOW}
                  className="bg-surface rounded-lg border border-border p-3 flex-row items-center gap-3 active:opacity-95"
                >
                  <Image
                    source={{ uri: resto.foto_url }}
                    className="w-[84px] h-[84px] rounded-md bg-canvas"
                    resizeMode="cover"
                  />
                  <View className="flex-1 gap-1">
                    <View className="flex-row items-start justify-between gap-2">
                      <Text
                        numberOfLines={1}
                        className="font-title text-[15px] text-text-primary flex-1"
                      >
                        {resto.nama}
                      </Text>
                      <View className="flex-row items-center gap-0.5">
                        <MaterialIcons
                          name="star"
                          size={14}
                          color={COLORS.accentWarm}
                        />
                        <Text className="font-label-semibold text-[12px] text-text-primary">
                          {resto.rating.toFixed(1)}
                        </Text>
                      </View>
                    </View>
                    <Text
                      numberOfLines={1}
                      className="font-body text-[13px] text-text-secondary"
                    >
                      {resto.kategori} • {resto.alamat}
                    </Text>
                    <View className="flex-row items-center gap-2 pt-1">
                      <View className="px-2 py-0.5 rounded-full bg-primary-tint">
                        <Text className="font-label-semibold text-[11px] text-on-primary-tint">
                          {formatDistance(resto.distance_km)}
                        </Text>
                      </View>
                      <Text className="font-label text-[12px] text-text-secondary">
                        {resto.estimated_minutes} mnt
                      </Text>
                    </View>
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Modal Pilih Titik Lokasi (Hanya Universitas Langlangbuana Bandung & Rumah) */}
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
                Pilih Titik Lokasi
              </Text>
              <Pressable onPress={() => setLocationModalOpen(false)}>
                <MaterialIcons
                  name="close"
                  size={22}
                  color={COLORS.textSecondary}
                />
              </Pressable>
            </View>

            <View className="gap-2.5">
              {CAMPUS_PRESETS.map((preset) => {
                const isSelected = campusConfig.name === preset.name;
                return (
                  <Pressable
                    key={preset.name}
                    onPress={async () => {
                      await updateCampusConfig(preset);
                      setLocationModalOpen(false);
                    }}
                    className={`p-3.5 rounded-lg flex-row items-center justify-between ${
                      isSelected
                        ? "border-2 border-primary bg-primary-tint/50"
                        : "border border-border bg-canvas"
                    }`}
                  >
                    <View className="flex-row items-center gap-3 flex-1 pr-2">
                      <View className="w-10 h-10 rounded-full bg-primary-tint items-center justify-center">
                        <MaterialIcons
                          name={preset.name === "Rumah" ? "home" : "school"}
                          size={20}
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
                    <View
                      className={`w-4 h-4 rounded-full bg-surface ${
                        isSelected
                          ? "border-[4px] border-primary"
                          : "border border-outline"
                      }`}
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
