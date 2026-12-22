import { MaterialIcons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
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

import { TrackingMapWebView } from "@/components/TrackingMapWebView";
import {
  getOrderWithDetails,
  recordDeliveryLocation,
  updateOrderStatus,
} from "@/db/database";
import { CARD_SHADOW, COLORS } from "@/theme/tokens";
import type {
  Coordinate,
  OrderStatus,
  OrderWithRelations,
  RouteResult,
} from "@/types/models";
import {
  fetchOsrmRoute,
  formatDistance,
  formatRupiah,
  interpolateRoutePosition,
} from "@/utils/gis";

const STEPS: {
  key: OrderStatus;
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
}[] = [
  { key: "Dikonfirmasi", label: "Dikonfirmasi", icon: "check" },
  { key: "Dimasak", label: "Dimasak", icon: "restaurant" },
  { key: "Diantar", label: "Diantar", icon: "two-wheeler" },
  { key: "Selesai", label: "Selesai", icon: "verified" },
];

function statusToStepIndex(status: OrderStatus): number {
  const idx = STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
}

export default function OrderTrackingScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);
  const backRoute = "/(tabs)/orders" as const;

  const [order, setOrder] = useState<OrderWithRelations | null>(null);
  const [route, setRoute] = useState<RouteResult | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [status, setStatus] = useState<OrderStatus>("Dikonfirmasi");
  const [loading, setLoading] = useState(true);
  const lastRecordedStepRef = useRef(-1);

  useEffect(() => {
    let active = true;
    (async () => {
      if (Number.isNaN(orderId)) return;
      const detail = await getOrderWithDetails(orderId);
      if (!active || !detail) {
        setLoading(false);
        return;
      }
      setOrder(detail);
      setStatus(detail.status);

      const initialProgress =
        detail.status === "Selesai"
          ? 1
          : detail.status === "Diantar"
          ? 0.45
          : detail.status === "Dimasak"
          ? 0.12
          : 0.02;
      setProgress(initialProgress);

      const routeRes = await fetchOsrmRoute(
        { latitude: detail.restaurant_lat, longitude: detail.restaurant_lng },
        { latitude: detail.tujuan_lat, longitude: detail.tujuan_lng }
      );
      if (active) {
        setRoute(routeRes);
        setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [orderId]);

  // Polling sinkronisasi status dari Web Admin PHP setiap 4 detik
  useEffect(() => {
    if (!order || status === "Selesai") return;
    const poll = setInterval(async () => {
      const latest = await getOrderWithDetails(order.order_id);
      if (latest && latest.status !== status) {
        setStatus(latest.status);
        if (latest.status === "Selesai") setProgress(1);
        else if (latest.status === "Diantar") setProgress((p) => Math.max(p, 0.45));
        else if (latest.status === "Dimasak") setProgress((p) => Math.max(p, 0.15));
      }
    }, 4000);
    return () => clearInterval(poll);
  }, [order, status]);

  // Simulasi pergerakan kurir secara dinamis sepanjang rute OSRM
  useEffect(() => {
    if (!order || !route || status === "Selesai") return;

    const timer = setInterval(() => {
      setProgress((prev) => {
        const next = Math.min(1, Number((prev + 0.045).toFixed(3)));
        return next;
      });
    }, 1400);

    return () => clearInterval(timer);
  }, [order, route, status]);

  // Sinkronisasi status pesanan & rekam titik posisi kurir ke SQLite Delivery_Locations
  useEffect(() => {
    if (!order || !route) return;

    let nextStatus: OrderStatus = "Dikonfirmasi";
    if (progress >= 1) nextStatus = "Selesai";
    else if (progress >= 0.25) nextStatus = "Diantar";
    else if (progress >= 0.08) nextStatus = "Dimasak";

    if (nextStatus !== status) {
      setStatus(nextStatus);
      updateOrderStatus(order.order_id, nextStatus).catch(() => {});
    }

    const bucket = Math.floor(progress * 10);
    if (bucket !== lastRecordedStepRef.current) {
      lastRecordedStepRef.current = bucket;
      const pos = interpolateRoutePosition(route.coordinates, progress);
      recordDeliveryLocation(order.order_id, pos.latitude, pos.longitude).catch(
        () => {}
      );
    }
  }, [progress, order, route, status]);

  const courierLocation: Coordinate = useMemo(() => {
    if (!order) {
      return { latitude: -6.931046586202731, longitude: 107.61515102494555 };
    }
    if (!route) {
      return { latitude: order.restaurant_lat, longitude: order.restaurant_lng };
    }
    return interpolateRoutePosition(route.coordinates, progress);
  }, [order, route, progress]);

  const remainingDistanceKm = useMemo(() => {
    const base = route?.distanceKm ?? order?.jarak_km ?? 1.2;
    return Number(Math.max(0, base * (1 - progress)).toFixed(1));
  }, [route, order, progress]);

  const remainingMinutes = useMemo(() => {
    if (progress >= 1) return 0;
    const baseMin = route?.durationMinutes ?? 12;
    return Math.max(1, Math.round(baseMin * (1 - progress)));
  }, [route, progress]);

  const handleFastForward = async () => {
    if (!order) return;
    if (progress < 0.5) {
      setProgress(0.65);
    } else {
      setProgress(1);
      setStatus("Selesai");
      await updateOrderStatus(order.order_id, "Selesai");
      await recordDeliveryLocation(
        order.order_id,
        order.tujuan_lat,
        order.tujuan_lng
      );
    }
  };

  if (loading) {
    return (
      <View className="flex-1 bg-canvas items-center justify-center gap-3">
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text className="font-label text-[13px] text-text-secondary">
          Memuat rute pengantaran GIS...
        </Text>
      </View>
    );
  }

  if (!order) {
    return (
      <View className="flex-1 bg-canvas items-center justify-center p-6 gap-3">
        <Text className="font-title text-[16px] text-text-primary">
          Data pesanan tidak ditemukan
        </Text>
        <Pressable
          onPress={() => router.replace("/(tabs)/orders")}
          className="px-4 py-2.5 rounded-md bg-primary"
        >
          <Text className="font-label-semibold text-[13px] text-on-primary">
            Ke Daftar Pesanan
          </Text>
        </Pressable>
      </View>
    );
  }

  const activeStepIdx = statusToStepIndex(status);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.canvas }}>
      {/* Top ~55% GIS Route Map Area */}
      <View
        style={{ flex: 55, width: "100%", backgroundColor: "#EEF2F6" }}
        className="relative"
      >
        <TrackingMapWebView
          restaurantLocation={{
            latitude: order.restaurant_lat,
            longitude: order.restaurant_lng,
          }}
          customerLocation={{
            latitude: order.tujuan_lat,
            longitude: order.tujuan_lng,
          }}
          courierLocation={courierLocation}
          routeCoordinates={
            route?.coordinates ?? [
              { latitude: order.restaurant_lat, longitude: order.restaurant_lng },
              { latitude: order.tujuan_lat, longitude: order.tujuan_lng },
            ]
          }
          progress={progress}
        />

        {/* Top Floating Bar */}
        <View
          style={{ top: insets.top + 10 }}
          className="absolute left-4 right-4 flex-row items-center justify-between"
        >
          <Pressable
            onPress={() => router.replace(backRoute)}
            style={CARD_SHADOW}
            className="w-10 h-10 rounded-full bg-surface border border-border items-center justify-center active:bg-primary-tint"
          >
            <MaterialIcons name="arrow-back" size={20} color={COLORS.primary} />
          </Pressable>

          <View
            style={CARD_SHADOW}
            className="px-4 py-2 rounded-full bg-surface border border-border"
          >
            <Text className="font-label-semibold text-[12px] text-primary">
              Pesanan #{order.order_code}
            </Text>
          </View>

          <View className="w-10" />
        </View>

        {/* Floating ETA Card */}
        <View
          style={CARD_SHADOW}
          className="absolute bottom-8 left-4 bg-surface rounded-lg border border-border px-3.5 py-2.5"
        >
          <Text className="font-label text-[11px] text-text-secondary">
            Estimasi Tiba {route?.source === "osrm" ? "• Rute OSRM" : "• Offline"}
          </Text>
          <Text className="font-headline text-[18px] text-primary mt-0.5">
            {status === "Selesai" ? "Tiba Sekarang" : `${remainingMinutes} menit`}
          </Text>
          <Text className="font-label-semibold text-[11px] text-primary-light">
            {status === "Selesai"
              ? "0.0 km • Selesai"
              : `${formatDistance(remainingDistanceKm)} lagi`}
          </Text>
        </View>
      </View>

      {/* Bottom ~45% White Bottom Sheet */}
      <View
        style={{
          flex: 45,
          shadowColor: COLORS.primary,
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.08,
          shadowRadius: 16,
          elevation: 8,
          paddingBottom: Math.max(insets.bottom, 16),
        }}
        className="-mt-5 bg-surface rounded-t-xl border-t border-border px-4 pt-3"
      >
        <View className="w-10 h-1 rounded-full bg-outline self-center mb-4" />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ gap: 16, paddingBottom: 12 }}
        >
          {/* 4-Step Horizontal Progress Stepper */}
          <View className="flex-row items-start justify-between">
            {STEPS.map((step, idx) => {
              const isCompleted =
                idx < activeStepIdx ||
                (idx === activeStepIdx && status === "Selesai");
              const isCurrent = idx === activeStepIdx && status !== "Selesai";

              const circleClass = isCompleted
                ? "bg-success"
                : isCurrent
                ? "bg-primary"
                : "bg-canvas border border-outline";

              const iconColor =
                isCompleted || isCurrent ? COLORS.onPrimary : COLORS.textMuted;

              const textClass = isCompleted
                ? "text-success"
                : isCurrent
                ? "text-primary font-label-semibold"
                : "text-text-muted";

              return (
                <View key={step.key} className="flex-1 items-center gap-1.5">
                  <View
                    className={`w-7 h-7 rounded-full items-center justify-center ${circleClass}`}
                  >
                    <MaterialIcons
                      name={isCompleted ? "check" : step.icon}
                      size={15}
                      color={iconColor}
                    />
                  </View>
                  <Text
                    numberOfLines={1}
                    className={`font-label text-[11px] text-center ${textClass}`}
                  >
                    {step.label}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* Courier Info Card */}
          <View className="bg-canvas rounded-lg border border-border p-3 flex-row items-center justify-between gap-3">
            <View className="flex-row items-center gap-3 flex-1">
              <Image
                source={{ uri: order.courier_photo }}
                className="w-12 h-12 rounded-full border border-border bg-surface"
                resizeMode="cover"
              />
              <View className="flex-1">
                <Text className="font-title text-[15px] text-text-primary">
                  {order.courier_name}
                </Text>
                <View className="flex-row items-center gap-1 mt-0.5">
                  <MaterialIcons
                    name="star"
                    size={14}
                    color={COLORS.accentWarm}
                  />
                  <Text className="font-label text-[12px] text-text-secondary">
                    {order.courier_rating.toFixed(1)} • {order.courier_plate}
                  </Text>
                </View>
              </View>
            </View>

            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={() =>
                  Alert.alert(
                    "Chat Kurir (Simulasi)",
                    `${order.courier_name}: "Halo kak, pesanan sedang dalam perjalanan menuju ${order.alamat_pengiriman}."`
                  )
                }
                className="w-10 h-10 rounded-full bg-surface border border-border items-center justify-center active:bg-primary-tint"
              >
                <MaterialIcons name="chat" size={18} color={COLORS.primary} />
              </Pressable>
              <Pressable
                onPress={() =>
                  Alert.alert(
                    "Telepon Kurir (Simulasi)",
                    `Menghubungi ${order.courier_name} (${order.courier_phone})...`
                  )
                }
                className="w-10 h-10 rounded-full bg-surface border border-border items-center justify-center active:bg-primary-tint"
              >
                <MaterialIcons name="call" size={18} color={COLORS.primary} />
              </Pressable>
            </View>
          </View>

          {/* Compact Order Summary + Demo Speedup Button */}
          <View className="gap-3">
            <View className="flex-row items-center justify-between">
              <Text
                numberOfLines={1}
                className="font-body text-[13px] text-text-secondary flex-1 pr-2"
              >
                {order.restaurant_name} • {order.item_count} Item
              </Text>
              <Text className="font-metric text-[15px] text-primary">
                {formatRupiah(order.total)}
              </Text>
            </View>

            {status !== "Selesai" ? (
              <Pressable
                onPress={handleFastForward}
                className="w-full py-2.5 px-4 rounded-md bg-surface border border-border flex-row items-center justify-center gap-1.5 active:bg-primary-tint"
              >
                <MaterialIcons
                  name="fast-forward"
                  size={18}
                  color={COLORS.primary}
                />
                <Text className="font-label-semibold text-[13px] text-primary">
                  Percepat Simulasi
                </Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={() => router.replace("/(tabs)")}
                className="w-full py-2.5 px-4 rounded-md bg-primary flex-row items-center justify-center gap-1.5 active:opacity-90"
              >
                <MaterialIcons
                  name="check-circle"
                  size={18}
                  color={COLORS.onPrimary}
                />
                <Text className="font-label-semibold text-[13px] text-on-primary">
                  Pesanan Selesai • Kembali ke Beranda
                </Text>
              </Pressable>
            )}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}
