import React, { useEffect, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius } from "../theme";
import { Product } from "../types";

type Props = { product: Product; height?: number; rounded?: boolean };

export function ProductArtwork({
  product,
  height = 148,
  rounded = true,
}: Props) {
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => setImageFailed(false), [product.imageUrl]);
  return (
    <View style={[styles.frame, { height }, rounded && styles.rounded]}>
      {!imageFailed && product.imageUrl ? (
        <Image
          source={{ uri: product.imageUrl }}
          resizeMode="cover"
          style={styles.absoluteImage}
          onError={() => setImageFailed(true)}
        />
      ) : (
        <View style={styles.fallback}>
          <View style={styles.orb} />
          <Ionicons name="leaf-outline" size={42} color={colors.forest} />
          <Text style={styles.fallbackLabel}>CEYLON LEAF</Text>
        </View>
      )}
      <View style={styles.caption}>
        <Text numberOfLines={1} style={styles.captionText}>
          {product.origin.toUpperCase()} · SMALL BATCH
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: "100%", overflow: "hidden", backgroundColor: "#E5E9DC" },
  absoluteImage: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  rounded: { borderRadius: radius.md },
  fallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E6ECDD",
  },
  orb: {
    width: 118,
    height: 118,
    borderRadius: 59,
    backgroundColor: "#D6E4D0",
    position: "absolute",
    top: -20,
    right: -16,
  },
  fallbackLabel: {
    color: colors.forest,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 2,
    marginTop: 7,
  },
  caption: {
    position: "absolute",
    left: 9,
    bottom: 9,
    backgroundColor: "rgba(20,47,36,0.78)",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    maxWidth: "92%",
  },
  captionText: {
    color: colors.paper,
    fontSize: 8,
    letterSpacing: 0.7,
    fontWeight: "700",
  },
});
