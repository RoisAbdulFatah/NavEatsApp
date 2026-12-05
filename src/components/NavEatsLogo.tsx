import React from "react";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { COLORS } from "@/theme/tokens";

export function NavEatsLogo({ size = 64 }: { size?: number }) {
  const iconSize = Math.round(size * 0.5);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: COLORS.primary,
        alignItems: "center",
        justifyContent: "center",
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.16,
        shadowRadius: 12,
        elevation: 4,
      }}
    >
      <Svg width={iconSize} height={iconSize} viewBox="0 0 32 32" fill="none">
        <Path
          d="M16 3C10.477 3 6 7.477 6 13C6 20.25 16 29 16 29C16 29 26 20.25 26 13C26 7.477 21.523 3 16 3Z"
          stroke={COLORS.onPrimary}
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <Path
          d="M13 9V14M13 14V18M11 9V12.5C11 13.328 11.672 14 12.5 14H13.5C14.328 14 15 13.328 15 12.5V9M19 9V18M19 9C20.105 9 21 9.895 21 11V13H19"
          stroke={COLORS.onPrimary}
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
