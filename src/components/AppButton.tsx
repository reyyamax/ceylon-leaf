import React from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  ViewStyle,
} from "react-native";
import { colors, radius } from "../theme";

type Props = {
  title: string;
  onPress: () => void;
  variant?: "primary" | "outline" | "ghost" | "danger";
  disabled?: boolean;
  loading?: boolean;
  compact?: boolean;
  style?: ViewStyle;
};

export function AppButton({
  title,
  onPress,
  variant = "primary",
  disabled,
  loading,
  compact,
  style,
}: Props) {
  const isDisabled = Boolean(disabled || loading);
  return (
    <TouchableOpacity
      accessibilityRole="button"
      activeOpacity={0.82}
      disabled={isDisabled}
      onPress={onPress}
      style={[
        styles.base,
        compact && styles.compact,
        variant === "primary" && styles.primary,
        variant === "outline" && styles.outline,
        variant === "ghost" && styles.ghost,
        variant === "danger" && styles.danger,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={
            variant === "outline" || variant === "ghost"
              ? colors.ink
              : colors.paper
          }
        />
      ) : (
        <Text
          style={[
            styles.label,
            variant === "outline" && styles.outlineLabel,
            variant === "ghost" && styles.ghostLabel,
            variant === "danger" && styles.dangerLabel,
            compact && styles.compactLabel,
          ]}
        >
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 50,
    paddingHorizontal: 19,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  compact: { minHeight: 39, paddingHorizontal: 14, borderRadius: 13 },
  primary: {
    backgroundColor: colors.forest,
    shadowColor: colors.forestDeep,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.13,
    shadowRadius: 7,
    elevation: 3,
  },
  outline: {
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
  },
  ghost: { backgroundColor: colors.leafPale },
  danger: { backgroundColor: colors.dangerPale },
  disabled: { opacity: 0.48 },
  label: {
    color: colors.paper,
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.15,
  },
  outlineLabel: { color: colors.ink },
  ghostLabel: { color: colors.forest },
  dangerLabel: { color: colors.danger },
  compactLabel: { fontSize: 13 },
});
