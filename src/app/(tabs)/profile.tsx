import { MaterialIcons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CAMPUS_PRESETS } from "@/config/campus";
import { useApp } from "@/context/AppContext";
import { getGisStatistics, testApiConnection } from "@/db/database";
import { CARD_SHADOW, COLORS } from "@/theme/tokens";
import type { GisStatistics } from "@/types/models";
import { formatCoordinate } from "@/utils/gis";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || "NE";
}

export default function ProfileScreen() {
  const {
    user,
    apiBaseUrl,
    serverConnected,
    userLocation,
    campusConfig,
    updateCampusConfig,
    updateApiBaseUrl,
    logout,
  } = useApp();

  const [stats, setStats] = useState<GisStatistics>({
    totalRestaurants: 0,
    totalFoods: 0,
    totalTransactions: 0,
    averageDistanceKm: 0,
    categoryDistribution: [],
  });

  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [serverModalVisible, setServerModalVisible] = useState(false);
  const [serverInput, setServerInput] = useState(apiBaseUrl);
  const [testingServer, setTestingServer] = useState(false);
  const [serverFeedback, setServerFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const loadStats = useCallback(async () => {
    const data = await getGisStatistics(
      userLocation.latitude,
      userLocation.longitude,
      user?.user_id
    );
    setStats(data);
  }, [userLocation.latitude, userLocation.longitude, user?.user_id]);

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [loadStats])
  );

  const handleTestServer = async () => {
    setTestingServer(true);
    setServerFeedback(null);
    try {
      const res = await testApiConnection(serverInput);
      setServerFeedback({ ok: res.ok, text: res.message });
    } finally {
      setTestingServer(false);
    }
  };

  const handleSaveServer = async () => {
    const saved = await updateApiBaseUrl(serverInput);
    setServerInput(saved);
    setServerModalVisible(false);
    await loadStats();
  };

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  const maxCatCount = Math.max(
    1,
    ...stats.categoryDistribution.map((c) => c.count)
  );

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      {/* Top Header */}
      <View className="bg-surface border-b border-border px-4 py-3.5">
        <Text className="font-headline text-[22px] leading-7 text-text-primary tracking-[-0.3px]">
          Profil &amp; Statistik GIS
        </Text>
      </View>

      <ScrollView
        className="flex-1 bg-canvas"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 28,
          gap: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Card */}
        <View
          style={CARD_SHADOW}
          className="bg-surface rounded-lg border border-border p-4 flex-row items-center gap-3"
        >
          <View className="w-14 h-14 rounded-full bg-primary items-center justify-center">
            <Text className="font-headline text-[18px] text-on-primary">
              {getInitials(user?.nama ?? "Mahasiswa Unla")}
            </Text>
          </View>
          <View className="flex-1 gap-1">
            <View className="flex-row items-center gap-2 flex-wrap">
              <Text className="font-title text-[16px] text-text-primary">
                {user?.nama ?? "Mahasiswa Unla"}
              </Text>
              <View className="px-2 py-0.5 rounded-full bg-primary-tint">
                <Text className="font-label text-[11px] text-on-primary-tint">
                  Pelanggan
                </Text>
              </View>
            </View>
            <Text className="font-body text-[13px] text-text-secondary">
              {user?.email ?? "mahasiswa@unla.ac.id"}
            </Text>
          </View>
        </View>

        {/* 2x2 KPI Grid */}
        <View className="gap-3">
          <Text className="font-title text-[16px] text-text-primary">
            Statistik GIS &amp; Transaksi
          </Text>

          <View className="flex-row gap-3">
            <View
              style={CARD_SHADOW}
              className="flex-1 bg-surface rounded-lg border border-border p-3 gap-1"
            >
              <View className="w-8 h-8 rounded-md bg-primary-tint items-center justify-center mb-1">
                <MaterialIcons
                  name="storefront"
                  size={18}
                  color={COLORS.primary}
                />
              </View>
              <Text className="font-headline text-[22px] text-primary">
                {stats.totalRestaurants}
              </Text>
              <Text className="font-label text-[12px] text-text-secondary">
                Restoran Terdaftar
              </Text>
            </View>

            <View
              style={CARD_SHADOW}
              className="flex-1 bg-surface rounded-lg border border-border p-3 gap-1"
            >
              <View className="w-8 h-8 rounded-md bg-primary-tint items-center justify-center mb-1">
                <MaterialIcons
                  name="restaurant-menu"
                  size={18}
                  color={COLORS.primary}
                />
              </View>
              <Text className="font-headline text-[22px] text-primary">
                {stats.totalFoods}
              </Text>
              <Text className="font-label text-[12px] text-text-secondary">
                Menu Tersedia
              </Text>
            </View>
          </View>

          <View className="flex-row gap-3">
            <View
              style={CARD_SHADOW}
              className="flex-1 bg-surface rounded-lg border border-border p-3 gap-1"
            >
              <View className="w-8 h-8 rounded-md bg-primary-tint items-center justify-center mb-1">
                <MaterialIcons
                  name="receipt-long"
                  size={18}
                  color={COLORS.primary}
                />
              </View>
              <Text className="font-headline text-[22px] text-primary">
                {stats.totalTransactions}
              </Text>
              <Text className="font-label text-[12px] text-text-secondary">
                Total Transaksi
              </Text>
            </View>

            <View
              style={CARD_SHADOW}
              className="flex-1 bg-surface rounded-lg border border-border p-3 gap-1"
            >
              <View className="w-8 h-8 rounded-md bg-primary-tint items-center justify-center mb-1">
                <MaterialIcons
                  name="near-me"
                  size={18}
                  color={COLORS.primary}
                />
              </View>
              <Text className="font-headline text-[22px] text-primary">
                {stats.averageDistanceKm.toFixed(1)} km
              </Text>
              <Text className="font-label text-[12px] text-text-secondary">
                Rata-rata Jarak
              </Text>
            </View>
          </View>
        </View>

        {/* Horizontal Bar Chart: Persebaran Kategori Restoran */}
        <View
          style={CARD_SHADOW}
          className="bg-surface rounded-lg border border-border p-4 gap-3.5"
        >
          <Text className="font-title text-[16px] text-text-primary">
            Persebaran Kategori Restoran
          </Text>

          <View className="gap-3">
            {stats.categoryDistribution.map((item, idx) => {
              const pct = Math.max(
                12,
                Math.round((item.count / maxCatCount) * 100)
              );
              const barColor =
                idx % 2 === 0 ? "bg-primary" : "bg-primary-light";
              return (
                <View key={item.kategori} className="gap-1.5">
                  <View className="flex-row justify-between">
                    <Text className="font-label text-[12px] text-text-primary">
                      {item.kategori}
                    </Text>
                    <Text className="font-label-semibold text-[12px] text-primary">
                      {item.count} titik
                    </Text>
                  </View>
                  <View className="w-full h-2.5 rounded-full bg-canvas overflow-hidden">
                    <View
                      style={{ width: `${pct}%` }}
                      className={`h-full rounded-full ${barColor}`}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Settings List Card */}
        <View
          style={CARD_SHADOW}
          className="bg-surface rounded-lg border border-border overflow-hidden"
        >
          <Pressable
            onPress={() => setLocationModalVisible(true)}
            className="px-4 py-3.5 flex-row items-center justify-between border-b border-border active:bg-canvas"
          >
            <View className="flex-row items-center gap-3 flex-1">
              <MaterialIcons name="pin-drop" size={20} color={COLORS.primary} />
              <View className="flex-1">
                <Text className="font-title text-[15px] text-text-primary">
                  Pilih Titik Lokasi
                </Text>
                <Text className="font-mono text-[11px] text-text-secondary">
                  {campusConfig.name} •{" "}
                  {formatCoordinate(
                    userLocation.latitude,
                    userLocation.longitude
                  )}
                </Text>
              </View>
            </View>
            <MaterialIcons
              name="chevron-right"
              size={20}
              color={COLORS.textSecondary}
            />
          </Pressable>

          <Pressable
            onPress={() => {
              setServerInput(apiBaseUrl);
              setServerFeedback(null);
              setServerModalVisible(true);
            }}
            className="px-4 py-3.5 flex-row items-center justify-between border-b border-border active:bg-canvas"
          >
            <View className="flex-row items-center gap-3 flex-1">
              <MaterialIcons name="dns" size={20} color={COLORS.primary} />
              <View className="flex-1">
                <View className="flex-row items-center gap-2">
                  <Text className="font-title text-[15px] text-text-primary">
                    Server API PHP
                  </Text>
                  <View
                    className={`w-2 h-2 rounded-full ${
                      serverConnected ? "bg-success" : "bg-danger"
                    }`}
                  />
                </View>
                <Text
                  numberOfLines={1}
                  className="font-mono text-[11px] text-text-secondary"
                >
                  {apiBaseUrl}
                </Text>
              </View>
            </View>
            <MaterialIcons
              name="chevron-right"
              size={20}
              color={COLORS.textSecondary}
            />
          </Pressable>

          <Pressable
            onPress={handleLogout}
            className="px-4 py-3.5 flex-row items-center gap-3 active:bg-danger-tint"
          >
            <MaterialIcons name="logout" size={20} color={COLORS.danger} />
            <Text className="font-title text-[15px] text-danger">Keluar</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Modal: Hanya 2 Pilihan Titik Koordinat */}
      <Modal
        visible={locationModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setLocationModalVisible(false)}
      >
        <View className="flex-1 bg-black/40 justify-end">
          <View className="bg-surface rounded-t-xl p-5 gap-3.5">
            <View className="flex-row items-center justify-between">
              <Text className="font-title-bold text-[18px] text-text-primary">
                Pilih Titik Lokasi
              </Text>
              <Pressable onPress={() => setLocationModalVisible(false)}>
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
                      setLocationModalVisible(false);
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

      {/* Modal: Atur Server API PHP */}
      <Modal
        visible={serverModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setServerModalVisible(false)}
      >
        <View className="flex-1 bg-black/40 justify-end">
          <View className="bg-surface rounded-t-xl p-5 gap-3.5">
            <View className="flex-row items-center justify-between">
              <Text className="font-title-bold text-[17px] text-text-primary">
                Atur Alamat Server PHP
              </Text>
              <Pressable onPress={() => setServerModalVisible(false)}>
                <MaterialIcons
                  name="close"
                  size={22}
                  color={COLORS.textSecondary}
                />
              </Pressable>
            </View>

            <Text className="font-body text-[12px] text-text-secondary">
              Masukkan URL server PHP Render (https://...onrender.com/api) atau
              IP lokal agar sinkron dengan Web Admin &amp; Supabase PostGIS.
            </Text>

            <TextInput
              value={serverInput}
              onChangeText={setServerInput}
              placeholder="http://192.168.1.2:8000/api"
              placeholderTextColor={COLORS.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              className="w-full px-3 py-3 rounded-md bg-canvas border border-border font-mono text-[12px] text-text-primary"
            />

            {serverFeedback ? (
              <View
                className={`rounded-md px-3 py-2.5 ${
                  serverFeedback.ok ? "bg-success-tint" : "bg-danger-tint"
                }`}
              >
                <Text
                  className={`font-label text-[12px] ${
                    serverFeedback.ok
                      ? "text-on-success-tint"
                      : "text-on-danger-tint"
                  }`}
                >
                  {serverFeedback.text}
                </Text>
              </View>
            ) : null}

            <View className="flex-row gap-2.5 pt-1">
              <Pressable
                onPress={handleTestServer}
                disabled={testingServer}
                className="flex-1 py-3 rounded-md bg-surface border border-border items-center"
              >
                {testingServer ? (
                  <ActivityIndicator size="small" color={COLORS.primary} />
                ) : (
                  <Text className="font-label-semibold text-[13px] text-primary">
                    Tes Koneksi
                  </Text>
                )}
              </Pressable>
              <Pressable
                onPress={handleSaveServer}
                className="flex-1 py-3 rounded-md bg-primary items-center"
              >
                <Text className="font-label-semibold text-[13px] text-on-primary">
                  Simpan URL
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
