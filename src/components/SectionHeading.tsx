import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { colors } from "../theme";

type Props = {
  title: string;
  subtitle?: string;
  action?: string;
  onAction?: () => void;
};

export function SectionHeading({ title, subtitle, action, onAction }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {action && onAction ? (
        <TouchableOpacity
          accessibilityRole="button"
          onPress={onAction}
          style={styles.action}
        >
          <Text style={styles.actionText}>{action}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  copy: { flex: 1 },
  title: {
    color: colors.ink,
    fontSize: 21,
    fontWeight: "800",
    letterSpacing: -0.45,
  },
  subtitle: { color: colors.muted, fontSize: 12, marginTop: 5 },
  action: { paddingVertical: 4, paddingLeft: 12 },
  actionText: { color: colors.forest, fontSize: 13, fontWeight: "700" },
});
