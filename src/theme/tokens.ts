export const COLORS = {
  primary: "#0F2942",
  onPrimary: "#FFFFFF",
  primaryLight: "#1E4E79",
  onPrimaryLight: "#FFFFFF",
  primaryTint: "#EAF1F8",
  onPrimaryTint: "#0F2942",
  canvas: "#F7F9FC",
  onCanvas: "#0B1B2B",
  surface: "#FFFFFF",
  onSurface: "#0B1B2B",
  border: "#E2E8F0",
  outline: "#CBD5E1",
  textPrimary: "#0B1B2B",
  textSecondary: "#5A6B7C",
  textMuted: "#64748B",
  accentWarm: "#D97706",
  onAccentWarm: "#2A2A2A",
  success: "#0F766E",
  onSuccess: "#FFFFFF",
  successTint: "#E6F4F1",
  onSuccessTint: "#0F766E",
  danger: "#DC2626",
  onDanger: "#FFFFFF",
  dangerTint: "#FEE2E2",
  onDangerTint: "#CB2323",
} as const;

export const RADII = {
  sm: 8,
  md: 12,
  default: 14,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const FONTS = {
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semibold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
  mono: "SplineSansMono_500Medium",
} as const;

export const CARD_SHADOW = {
  shadowColor: "#0F2942",
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.06,
  shadowRadius: 12,
  elevation: 2,
} as const;
