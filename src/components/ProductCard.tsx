import React from "react";
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppButton } from "./AppButton";
import { ProductArtwork } from "./ProductArtwork";
import { colors, formatLkr, radius } from "../theme";
import { Product } from "../types";

type Props = {
  product: Product;
  onPress: () => void;
  onAdd: (product: Product) => Promise<void>;
  style?: ViewStyle;
};

export function ProductCard({ product, onPress, onAdd, style }: Props) {
  const handleAdd = async () => {
    try {
      await onAdd(product);
    } catch (error) {
      Alert.alert(
        "Could not add item",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  };

  return (
    <View style={[styles.card, style]}>
      <TouchableOpacity
        activeOpacity={0.88}
        accessibilityRole="button"
        accessibilityLabel={`View ${product.name}`}
        onPress={onPress}
      >
        <ProductArtwork product={product} height={150} />
        <View style={styles.details}>
          <Text numberOfLines={1} style={styles.category}>
            {product.category.toUpperCase()}
          </Text>
          <Text numberOfLines={2} style={styles.name}>
            {product.name}
          </Text>
          <Text numberOfLines={1} style={styles.origin}>
            {product.origin}, Sri Lanka
          </Text>
        </View>
      </TouchableOpacity>
      <View style={styles.footer}>
        <Text style={styles.price}>{formatLkr(product.priceLkr)}</Text>
        <AppButton
          title="Add"
          compact
          disabled={product.stock < 1}
          onPress={() => {
            void handleAdd();
          }}
          style={styles.addButton}
        />
      </View>
      {product.stock < 1 ? (
        <View style={styles.soldOut}>
          <Ionicons name="alert-circle" size={13} color={colors.danger} />
          <Text style={styles.soldOutText}>Sold out</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 190,
    padding: 9,
    backgroundColor: colors.paper,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    shadowColor: "#18372C",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.045,
    shadowRadius: 12,
    elevation: 2,
  },
  details: { paddingTop: 11, paddingHorizontal: 2, minHeight: 84 },
  category: {
    color: colors.leaf,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.1,
  },
  name: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 19,
    marginTop: 5,
  },
  origin: { color: colors.muted, fontSize: 11, marginTop: 4 },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 5,
  },
  price: { color: colors.ink, fontSize: 13, fontWeight: "800", flexShrink: 1 },
  addButton: { marginLeft: 8 },
  soldOut: { flexDirection: "row", alignItems: "center", marginTop: 6, gap: 4 },
  soldOutText: { color: colors.danger, fontSize: 11, fontWeight: "700" },
});
