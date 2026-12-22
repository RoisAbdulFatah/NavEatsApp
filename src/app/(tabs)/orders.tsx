import { MaterialIcons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { Image, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import { getOrdersByUser } from "@/db/database";
import { CARD_SHADOW, COLORS } from "@/theme/tokens";
import type { OrderStatus, OrderWithRelations } from "@/types/models";
import { formatDistance, formatRupiah } from "@/utils/gis";

function getStatusBadgeStyle(status: OrderStatus) {
  if (status === "Selesai") {
    return {
      container: "bg-success-tint",
      dot: "bg-success",
      text: "text-on-success-tint",
    };
  }
  return {
    container: "bg-primary-tint",
    dot: "bg-primary",
    text: "text-on-primary-tint",
  };
}

function formatOrderDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function OrdersScreen() {
  const { user } = useApp();
  const [tab, setTab] = useState<"active" | "history">("active");
  const [orders, setOrders] = useState<OrderWithRelations[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchOrders = useCallback(async () => {
    if (!user) return;
    const rows = await getOrdersByUser(user.user_id);
    setOrders(rows);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      fetchOrders();
    }, [fetchOrders])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchOrders();
    } finally {
      setRefreshing(false);
    }
  };

  const visibleOrders = useMemo(() => {
    if (tab === "active") {
      return orders.filter((o) => o.status !== "Selesai");
    }
    return orders.filter((o) => o.status === "Selesai");
  }, [orders, tab]);

  const activeCount = useMemo(
    () => orders.filter((o) => o.status !== "Selesai").length,
    [orders]
  );

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      {/* Header */}
      <View className="bg-surface border-b border-border px-4 py-3.5">
        <Text className="font-headline text-[22px] leading-7 text-text-primary tracking-[-0.3px]">
          Pesanan Saya
        </Text>
      </View>

      <View className="flex-1 bg-canvas px-4 pt-4">
        {/* Segmented Filter */}
        <View className="flex-row p-1 rounded-md bg-surface border border-border gap-1 mb-4">
          <Pressable
            onPress={() => setTab("active")}
            className={`flex-1 py-2.5 rounded-sm items-center flex-row justify-center gap-1.5 ${
              tab === "active" ? "bg-primary" : "bg-transparent"
            }`}
          >
            <Text
              className={`font-label-semibold text-[12px] ${
                tab === "active" ? "text-on-primary" : "text-text-secondary"
              }`}
            >
              Berlangsung
            </Text>
            {activeCount > 0 ? (
              <View
                className={`px-1.5 py-0.5 rounded-full ${
                  tab === "active" ? "bg-primary-light" : "bg-primary-tint"
                }`}
              >
                <Text
                  className={`font-label text-[10px] ${
                    tab === "active" ? "text-on-primary" : "text-primary"
                  }`}
                >
                  {activeCount}
                </Text>
              </View>
            ) : null}
          </Pressable>

          <Pressable
            onPress={() => setTab("history")}
            className={`flex-1 py-2.5 rounded-sm items-center ${
              tab === "history" ? "bg-primary" : "bg-transparent"
            }`}
          >
            <Text
              className={`font-label-semibold text-[12px] ${
                tab === "history" ? "text-on-primary" : "text-text-secondary"
              }`}
            >
              Riwayat
            </Text>
          </Pressable>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
          contentContainerStyle={{ gap: 12, paddingBottom: 28 }}
        >
          {visibleOrders.length === 0 ? (
            <View
              style={CARD_SHADOW}
              className="bg-surface rounded-lg border border-border p-8 items-center gap-2 mt-4"
            >
              <View className="w-12 h-12 rounded-full bg-primary-tint items-center justify-center mb-1">
                <MaterialIcons
                  name="receipt-long"
                  size={24}
                  color={COLORS.primary}
                />
              </View>
              <Text className="font-title text-[15px] text-text-primary">
                {tab === "active"
                  ? "Belum ada pesanan berlangsung"
                  : "Belum ada riwayat pesanan"}
              </Text>
              <Text className="font-body text-[13px] text-text-secondary text-center">
                Jelajahi restoran terdekat di Beranda atau Peta GIS untuk mulai
                memesan makanan.
              </Text>
              <Pressable
                onPress={() => router.push("/(tabs)")}
                className="mt-2 px-4 py-2.5 rounded-md bg-primary"
              >
                <Text className="font-label-semibold text-[13px] text-on-primary">
                  Cari Makanan
                </Text>
              </Pressable>
            </View>
          ) : (
            visibleOrders.map((order) => {
              const badge = getStatusBadgeStyle(order.status);
              return (
                <View
                  key={order.order_id}
                  style={CARD_SHADOW}
                  className="bg-surface rounded-lg border border-border p-3.5 gap-3"
                >
                  <View className="flex-row items-center justify-between">
                    <Text className="font-mono text-[11px] text-text-secondary">
                      #{order.order_code} • {formatOrderDate(order.tanggal)}
                    </Text>
                    <View
                      className={`flex-row items-center gap-1.5 px-2.5 py-1 rounded-full ${badge.container}`}
                    >
                      <View className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                      <Text className={`font-label text-[11px] ${badge.text}`}>
                        {order.status}
                      </Text>
                    </View>
                  </View>

                  <View className="flex-row items-center gap-3">
                    <Image
                      source={{ uri: order.restaurant_photo }}
                      className="w-14 h-14 rounded-md bg-canvas"
                      resizeMode="cover"
                    />
                    <View className="flex-1 gap-0.5">
                      <Text
                        numberOfLines={1}
                        className="font-title text-[15px] text-text-primary"
                      >
                        {order.restaurant_name}
                      </Text>
                      <Text className="font-body text-[12px] text-text-secondary">
                        {order.item_count} Item • Jarak{" "}
                        {formatDistance(order.jarak_km)} • {order.metode_bayar}
                      </Text>
                      <Text className="font-metric text-[15px] text-primary mt-0.5">
                        {formatRupiah(order.total)}
                      </Text>
                    </View>
                  </View>

                  <View className="flex-row gap-2 pt-1 border-t border-border">
                    {order.status !== "Selesai" ? (
                      <Pressable
                        onPress={() =>
                          router.push({
                            pathname: "/tracking/[id]",
                            params: { id: String(order.order_id) },
                          })
                        }
                        className="flex-1 py-2.5 rounded-md bg-primary flex-row items-center justify-center gap-1.5 active:opacity-90"
                      >
                        <MaterialIcons
                          name="two-wheeler"
                          size={17}
                          color={COLORS.onPrimary}
                        />
                        <Text className="font-label-semibold text-[13px] text-on-primary">
                          Lacak Pesanan
                        </Text>
                      </Pressable>
                    ) : (
                      <>
                        <Pressable
                          onPress={() =>
                            router.push({
                              pathname: "/tracking/[id]",
                              params: { id: String(order.order_id) },
                            })
                          }
                          className="flex-1 py-2.5 rounded-md bg-canvas border border-border items-center"
                        >
                          <Text className="font-label-semibold text-[12px] text-primary">
                            Lihat Rute
                          </Text>
                        </Pressable>
                        <Pressable
                          onPress={() =>
                            router.push({
                              pathname: "/restaurant/[id]",
                              params: { id: String(order.restaurant_id) },
                            })
                          }
                          className="flex-1 py-2.5 rounded-md bg-primary items-center"
                        >
                          <Text className="font-label-semibold text-[12px] text-on-primary">
                            Pesan Lagi
                          </Text>
                        </Pressable>
                      </>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
