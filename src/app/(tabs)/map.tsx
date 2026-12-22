import { MaterialIcons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ExploreMapWebView } from "@/components/ExploreMapWebView";
import { RADIUS_OPTIONS_KM } from "@/config/campus";
import { useApp } from "@/context/AppContext";
import { CARD_SHADOW, COLORS } from "@/theme/tokens";
import { formatDistance } from "@/utils/gis";

export default function ExploreMapScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ focusId?: string }>();
  const {
    restaurants,
    userLocation,
    isLocating,
    refreshGpsLocation,
    reloadRestaurants,
  } = useApp();

  useFocusEffect(
    useCallback(() => {
      reloadRestaurants();
    }, [reloadRestaurants])
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [radiusKm, setRadiusKm] = useState<number | null>(2);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [recenterSignal, setRecenterSignal] = useState(0);

  useEffect(() => {
    if (params.focusId) {
      const parsed = Number(params.focusId);
      if (!Number.isNaN(parsed)) {
        setRadiusKm(null);
        setSelectedId(parsed);
      }
    }
  }, [params.focusId]);

  const filteredRestaurants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return restaurants.filter((r) => {
      const withinRadius = radiusKm === null || r.distance_km <= radiusKm;
      const matchesQuery =
        !q ||
        r.nama.toLowerCase().includes(q) ||
        r.kategori.toLowerCase().includes(q) ||
        r.alamat.toLowerCase().includes(q);
      return withinRadius && matchesQuery;
    });
  }, [restaurants, radiusKm, searchQuery]);

  const selectedRestaurant = useMemo(() => {
    if (selectedId !== null) {
      const found = filteredRestaurants.find(
        (r) => r.restaurant_id === selectedId
      );
      if (found) return found;
    }
    return filteredRestaurants[0] ?? null;
  }, [filteredRestaurants, selectedId]);

  const handleRecenter = async () => {
    await refreshGpsLocation();
    setRecenterSignal((n) => n + 1);
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#EEF2F6" }}>
      {/* Full-Bleed Interactive Leaflet OSM GIS Map */}
      <ExploreMapWebView
        userLocation={userLocation}
        restaurants={filteredRestaurants}
        selectedRestaurantId={selectedRestaurant?.restaurant_id ?? null}
        radiusKm={radiusKm}
        recenterSignal={recenterSignal}
        onSelectRestaurant={(id) => setSelectedId(id)}
      />

      {/* Floating Top Controls */}
      <View
        style={{ paddingTop: insets.top + 10 }}
        className="absolute top-0 left-0 right-0 px-4 gap-2.5"
        pointerEvents="box-none"
      >
        <View className="flex-row items-center gap-2">
          <View
            style={CARD_SHADOW}
            className="flex-1 flex-row items-center rounded-full bg-surface border border-border px-3.5"
          >
            <MaterialIcons
              name="search"
              size={20}
              color={COLORS.textSecondary}
            />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Cari resto di peta GIS..."
              placeholderTextColor={COLORS.textMuted}
              className="flex-1 py-2.5 px-2 font-body text-[13px] text-text-primary"
            />
            {searchQuery.length > 0 ? (
              <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
                <MaterialIcons
                  name="close"
                  size={16}
                  color={COLORS.textSecondary}
                />
              </Pressable>
            ) : null}
          </View>

          <Pressable
            onPress={handleRecenter}
            style={CARD_SHADOW}
            className="w-10 h-10 rounded-full bg-surface border border-border items-center justify-center active:bg-primary-tint"
          >
            {isLocating ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <MaterialIcons
                name="my-location"
                size={20}
                color={COLORS.primary}
              />
            )}
          </Pressable>
        </View>

        {/* Radius Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {RADIUS_OPTIONS_KM.map((opt) => {
            const active = radiusKm === opt.value;
            return (
              <Pressable
                key={opt.label}
                onPress={() => setRadiusKm(opt.value)}
                style={CARD_SHADOW}
                className={`px-3.5 py-1.5 rounded-full ${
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
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
          <View className="px-3 py-1.5 rounded-full bg-primary-tint border border-border justify-center">
            <Text className="font-label-semibold text-[11px] text-primary">
              {filteredRestaurants.length} titik
            </Text>
          </View>
        </ScrollView>
      </View>

      {/* Floating Bottom Preview Card */}
      <View
        className="absolute bottom-3 left-4 right-4"
        pointerEvents="box-none"
      >
        {selectedRestaurant ? (
          <View
            style={{
              ...CARD_SHADOW,
              shadowOpacity: 0.12,
              shadowRadius: 18,
              elevation: 6,
            }}
            className="bg-surface rounded-lg border border-border p-3 gap-3"
          >
            <View className="flex-row items-center gap-3">
              <Image
                source={{ uri: selectedRestaurant.foto_url }}
                className="w-16 h-16 rounded-md bg-canvas"
                resizeMode="cover"
              />
              <View className="flex-1 gap-0.5">
                <View className="flex-row items-start justify-between gap-2">
                  <Text
                    numberOfLines={1}
                    className="font-title text-[15px] text-text-primary flex-1"
                  >
                    {selectedRestaurant.nama}
                  </Text>
                  <View className="flex-row items-center gap-0.5">
                    <MaterialIcons
                      name="star"
                      size={14}
                      color={COLORS.accentWarm}
                    />
                    <Text className="font-label-semibold text-[12px] text-text-primary">
                      {selectedRestaurant.rating.toFixed(1)}
                    </Text>
                  </View>
                </View>
                <Text
                  numberOfLines={1}
                  className="font-body text-[13px] text-text-secondary"
                >
                  {selectedRestaurant.kategori} • {selectedRestaurant.jam_buka}
                </Text>
              </View>
            </View>

            {/* Two GIS Metrics Side by Side */}
            <View className="flex-row rounded-md bg-canvas border border-border p-2.5">
              <View className="flex-1 pr-2">
                <Text className="font-label text-[11px] text-text-secondary">
                  Jarak Haversine
                </Text>
                <Text className="font-metric text-[15px] text-primary mt-0.5">
                  {formatDistance(selectedRestaurant.distance_km)}
                </Text>
              </View>
              <View className="flex-1 pl-3 border-l border-border">
                <Text className="font-label text-[11px] text-text-secondary">
                  Rute Jalan
                </Text>
                <Text className="font-metric text-[15px] text-primary mt-0.5">
                  {formatDistance(selectedRestaurant.estimated_route_km)} •{" "}
                  {selectedRestaurant.estimated_minutes} mnt
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/restaurant/[id]",
                  params: { id: String(selectedRestaurant.restaurant_id) },
                })
              }
              className="w-full py-2.5 px-4 rounded-md bg-primary items-center active:opacity-90"
            >
              <Text className="font-label-semibold text-[14px] text-on-primary">
                Lihat Menu
              </Text>
            </Pressable>
          </View>
        ) : (
          <View
            style={CARD_SHADOW}
            className="bg-surface rounded-lg border border-border p-4 items-center gap-1"
          >
            <Text className="font-title text-[14px] text-text-primary">
              Tidak ada restoran dalam radius {radiusKm} km
            </Text>
            <Text className="font-body text-[12px] text-text-secondary text-center">
              Perbesar filter radius (3 km / 5 km / Semua) untuk melihat titik
              lainnya.
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
