import { Redirect } from "expo-router";
import React from "react";

import { useApp } from "@/context/AppContext";

export default function IndexGate() {
  const { user } = useApp();
  if (!user) {
    return <Redirect href="/login" />;
  }
  if (user.role === "Admin Demo") {
    return <Redirect href="/admin" />;
  }
  return <Redirect href="/(tabs)" />;
}
