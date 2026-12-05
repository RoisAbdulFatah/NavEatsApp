import { MaterialIcons } from "@expo/vector-icons";
import { Redirect, Tabs } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useApp } from "@/context/AppContext";
import { COLORS, FONTS } from "@/theme/tokens";

type CustomTabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>["tabBar"]>
>[0];

const TAB_META: Record<
  string,
  { label: string; icon: keyof typeof MaterialIcons.glyphMap }
> = {
  index: { label: "Beranda", icon: "home" },
  map: { label: "Peta GIS", icon: "explore" },
  orders: { label: "Pesanan", icon: "receipt-long" },
  profile: { label: "Profil", icon: "person" },
};

function NavEatsTabBar({ state, navigateToTab, insets }: CustomTabBarProps) {
  return (
    <View
      style={[
        styles.bar,
        { paddingBottom: Math.max(insets.bottom, 10) },
      ]}
    >
      {state.routes.map((route, index) => {
        const meta = TAB_META[route.name];
        if (!meta) return null;

        const isFocused = state.index === index;

        const onPress = () => {
          if (!isFocused) {
            navigateToTab(route.key);
          }
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            onPress={onPress}
            style={styles.tabItem}
          >
            <View
              style={[
                styles.indicator,
                {
                  backgroundColor: isFocused ? COLORS.primary : "transparent",
                },
              ]}
            />
            <MaterialIcons
              name={meta.icon}
              size={22}
              color={isFocused ? COLORS.primary : COLORS.textMuted}
            />
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={[
                styles.label,
                {
                  color: isFocused ? COLORS.primary : COLORS.textMuted,
                  fontFamily: isFocused ? FONTS.semibold : FONTS.medium,
                },
              ]}
            >
              {meta.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  const { user } = useApp();

  if (!user) {
    return <Redirect href="/login" />;
  }

  if (user.role === "Admin Demo") {
    return <Redirect href="/admin" />;
  }

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <NavEatsTabBar {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: "Beranda" }} />
      <Tabs.Screen name="map" options={{ title: "Peta GIS" }} />
      <Tabs.Screen name="orders" options={{ title: "Pesanan" }} />
      <Tabs.Screen name="profile" options={{ title: "Profil" }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 6,
    paddingHorizontal: 8,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 4,
    gap: 3,
  },
  indicator: {
    width: 24,
    height: 3,
    borderRadius: 999,
    marginBottom: 2,
  },
  label: {
    fontSize: 11,
    lineHeight: 14,
    textAlign: "center",
  },
});
