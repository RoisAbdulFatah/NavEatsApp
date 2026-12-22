import { MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { NavEatsLogo } from "@/components/NavEatsLogo";
import { useApp } from "@/context/AppContext";
import { testApiConnection } from "@/db/database";
import { CARD_SHADOW, COLORS } from "@/theme/tokens";

export default function LoginScreen() {
  const { login, register, apiBaseUrl, updateApiBaseUrl } = useApp();
  const [mode, setMode] = useState<"login" | "register">("login");

  // Login state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Register state (khusus Pelanggan; Admin hanya melalui Web Admin PHP)
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Modal Pengaturan URL Server PHP
  const [serverModalOpen, setServerModalOpen] = useState(false);
  const [serverInput, setServerInput] = useState(apiBaseUrl);
  const [testingServer, setTestingServer] = useState(false);
  const [serverFeedback, setServerFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const isLogin = mode === "login";

  const handleLogin = async () => {
    setErrorMsg(null);
    if (!email.trim() || !password.trim()) {
      setErrorMsg("Email dan kata sandi wajib diisi.");
      return;
    }
    setLoading(true);
    try {
      const res = await login(email, password);
      if (res.user) {
        router.replace("/(tabs)");
      } else {
        setErrorMsg(res.error ?? "Email atau kata sandi tidak cocok.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    setErrorMsg(null);
    if (!regName.trim() || !regEmail.trim() || !regPassword.trim()) {
      setErrorMsg("Semua kolom pendaftaran wajib diisi.");
      return;
    }
    if (regPassword.length < 6) {
      setErrorMsg("Kata sandi minimal 6 karakter.");
      return;
    }
    setLoading(true);
    try {
      const res = await register({
        nama: regName,
        email: regEmail,
        password: regPassword,
      });
      if (res.ok && res.user) {
        router.replace("/(tabs)");
      } else {
        setErrorMsg(res.error ?? "Gagal mendaftar.");
      }
    } finally {
      setLoading(false);
    }
  };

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
    setServerModalOpen(false);
    setErrorMsg(null);
  };

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "space-between",
            paddingHorizontal: 16,
            paddingVertical: 20,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Server API Button */}
          <View className="flex-row justify-end">
            <Pressable
              onPress={() => {
                setServerInput(apiBaseUrl);
                setServerFeedback(null);
                setServerModalOpen(true);
              }}
              className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-border active:bg-primary-tint"
            >
              <MaterialIcons name="dns" size={14} color={COLORS.primary} />
              <Text className="font-label text-[11px] text-primary">
                Server API
              </Text>
            </Pressable>
          </View>

          {/* Top Brand Header */}
          <View className="items-center pt-2 pb-4 gap-2">
            <NavEatsLogo size={64} />
            <View className="items-center gap-1 mt-1">
              <Text className="font-headline text-[22px] leading-7 text-text-primary tracking-[-0.3px]">
                NavEats
              </Text>
              <Text className="font-body text-[13px] leading-[19px] text-text-secondary text-center max-w-[260px]">
                Temukan kuliner terbaik di sekitar Universitas Langlangbuana
                Bandung, akurat sampai titik lokasi.
              </Text>
            </View>
          </View>

          {/* Auth Form Card */}
          <View
            style={CARD_SHADOW}
            className="bg-surface rounded-lg border border-border p-4 gap-4 my-4"
          >
            {/* Segmented Mode Switcher */}
            <View className="flex-row p-1 rounded-md bg-canvas border border-border gap-1">
              <Pressable
                onPress={() => {
                  setMode("login");
                  setErrorMsg(null);
                }}
                className={`flex-1 py-2 rounded-sm items-center ${
                  isLogin ? "bg-primary" : "bg-transparent"
                }`}
              >
                <Text
                  className={`font-label text-[12px] ${
                    isLogin ? "text-on-primary" : "text-text-secondary"
                  }`}
                >
                  Masuk
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setMode("register");
                  setErrorMsg(null);
                }}
                className={`flex-1 py-2 rounded-sm items-center ${
                  !isLogin ? "bg-primary" : "bg-transparent"
                }`}
              >
                <Text
                  className={`font-label text-[12px] ${
                    !isLogin ? "text-on-primary" : "text-text-secondary"
                  }`}
                >
                  Daftar
                </Text>
              </Pressable>
            </View>

            {errorMsg ? (
              <View className="bg-danger-tint rounded-md px-3 py-2.5 flex-row items-center gap-2">
                <MaterialIcons
                  name="error-outline"
                  size={16}
                  color={COLORS.danger}
                />
                <Text className="font-label text-[12px] text-on-danger-tint flex-1">
                  {errorMsg}
                </Text>
              </View>
            ) : null}

            {isLogin ? (
              <View className="gap-3">
                {/* Email */}
                <View className="gap-1">
                  <Text className="font-label text-[12px] text-text-primary">
                    Email
                  </Text>
                  <View className="flex-row items-center rounded-md bg-surface border border-border px-3">
                    <MaterialIcons
                      name="mail-outline"
                      size={18}
                      color={COLORS.textSecondary}
                    />
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      placeholder="mahasiswa@unla.ac.id"
                      placeholderTextColor={COLORS.textMuted}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      className="flex-1 py-3 px-2.5 font-body text-[13px] text-text-primary"
                    />
                  </View>
                </View>

                {/* Password */}
                <View className="gap-1">
                  <Text className="font-label text-[12px] text-text-primary">
                    Kata Sandi
                  </Text>
                  <View className="flex-row items-center rounded-md bg-surface border border-border px-3">
                    <MaterialIcons
                      name="lock-outline"
                      size={18}
                      color={COLORS.textSecondary}
                    />
                    <TextInput
                      value={password}
                      onChangeText={setPassword}
                      placeholder="Masukkan kata sandi"
                      placeholderTextColor={COLORS.textMuted}
                      secureTextEntry={!showPassword}
                      className="flex-1 py-3 px-2.5 font-body text-[13px] text-text-primary"
                    />
                    <Pressable
                      onPress={() => setShowPassword((v) => !v)}
                      hitSlop={8}
                    >
                      <MaterialIcons
                        name={showPassword ? "visibility-off" : "visibility"}
                        size={18}
                        color={COLORS.textSecondary}
                      />
                    </Pressable>
                  </View>
                </View>

                <View className="pt-1">
                  <Pressable
                    onPress={handleLogin}
                    disabled={loading}
                    className="w-full py-3.5 px-4 rounded-md bg-primary items-center justify-center active:opacity-90"
                  >
                    {loading ? (
                      <ActivityIndicator color={COLORS.onPrimary} size="small" />
                    ) : (
                      <Text className="font-label-semibold text-[14px] text-on-primary">
                        Masuk
                      </Text>
                    )}
                  </Pressable>
                </View>
              </View>
            ) : (
              <View className="gap-3">
                <View className="gap-1">
                  <Text className="font-label text-[12px] text-text-primary">
                    Nama Lengkap
                  </Text>
                  <TextInput
                    value={regName}
                    onChangeText={setRegName}
                    placeholder="Contoh: Rizky Pratama"
                    placeholderTextColor={COLORS.textMuted}
                    className="w-full px-3 py-3 rounded-md bg-surface border border-border font-body text-[13px] text-text-primary"
                  />
                </View>

                <View className="gap-1">
                  <Text className="font-label text-[12px] text-text-primary">
                    Email
                  </Text>
                  <TextInput
                    value={regEmail}
                    onChangeText={setRegEmail}
                    placeholder="nama@unla.ac.id"
                    placeholderTextColor={COLORS.textMuted}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    className="w-full px-3 py-3 rounded-md bg-surface border border-border font-body text-[13px] text-text-primary"
                  />
                </View>

                <View className="gap-1">
                  <Text className="font-label text-[12px] text-text-primary">
                    Kata Sandi
                  </Text>
                  <TextInput
                    value={regPassword}
                    onChangeText={setRegPassword}
                    placeholder="Minimal 6 karakter"
                    placeholderTextColor={COLORS.textMuted}
                    secureTextEntry
                    className="w-full px-3 py-3 rounded-md bg-surface border border-border font-body text-[13px] text-text-primary"
                  />
                </View>

                <Pressable
                  onPress={handleRegister}
                  disabled={loading}
                  className="w-full py-3.5 px-4 rounded-md bg-primary items-center justify-center mt-1 active:opacity-90"
                >
                  {loading ? (
                    <ActivityIndicator color={COLORS.onPrimary} size="small" />
                  ) : (
                    <Text className="font-label-semibold text-[14px] text-on-primary">
                      Buat Akun Pelanggan
                    </Text>
                  )}
                </Pressable>
              </View>
            )}
          </View>

          {/* Footer Link */}
          <View className="items-center pt-4 pb-2 flex-row justify-center gap-1">
            <Text className="font-body text-[13px] text-text-secondary">
              {isLogin ? "Belum punya akun?" : "Sudah punya akun?"}
            </Text>
            <Pressable
              onPress={() => {
                setMode(isLogin ? "register" : "login");
                setErrorMsg(null);
              }}
            >
              <Text className="font-label-semibold text-[14px] text-primary-light">
                {isLogin ? "Daftar sekarang" : "Masuk di sini"}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Modal Pengaturan Alamat Server PHP */}
      <Modal
        visible={serverModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setServerModalOpen(false)}
      >
        <View className="flex-1 bg-black/40 justify-end">
          <View className="bg-surface rounded-t-xl p-5 gap-3.5">
            <View className="flex-row items-center justify-between">
              <Text className="font-title-bold text-[17px] text-text-primary">
                Atur Alamat Server PHP
              </Text>
              <Pressable onPress={() => setServerModalOpen(false)}>
                <MaterialIcons
                  name="close"
                  size={22}
                  color={COLORS.textSecondary}
                />
              </Pressable>
            </View>

            <Text className="font-body text-[12px] text-text-secondary">
              Alamat default server cloud Vercel + Supabase sudah terpasang
              (https://naveats-admin.vercel.app/api).
            </Text>

            <TextInput
              value={serverInput}
              onChangeText={setServerInput}
              placeholder="https://naveats-admin.vercel.app/api"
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
