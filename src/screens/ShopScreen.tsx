import React, { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NavigationProp } from "@react-navigation/native";
import { ProductCard } from "../components/ProductCard";
import { useShop } from "../context/ShopContext";
import { colors, radius } from "../theme";
import { Product } from "../types";
import { RootStackParamList, TabParamList } from "../navigation/types";

type AppNav = NavigationProp<RootStackParamList & TabParamList>;
const categories = [
  "All",
  "Black tea",
  "Green tea",
  "White tea",
  "Herbal tea",
  "Spiced tea",
  "Flavoured tea",
];

export default function ShopScreen() {
  const navigation = useNavigation<AppNav>();
  const { products, addToCart, refreshProducts } = useShop();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [refreshing, setRefreshing] = useState(false);
  const { width } = useWindowDimensions();
  const desktopWeb = Platform.OS === "web";
  const columnCount = desktopWeb
    ? width >= 1440
      ? 5
      : width >= 1120
        ? 4
        : width >= 780
          ? 3
          : 2
    : 2;
  const listWidth = Math.min(width, 1320);
  const cardWidth = Math.max(
    145,
    (listWidth - 36 - 14 * (columnCount - 1)) / columnCount,
  );

  const filtered = useMemo(
    () =>
      products.filter((product) => {
        const matchesCategory =
          category === "All" ||
          product.category.toLowerCase() === category.toLowerCase();
        const search = query.trim().toLowerCase();
        const matchesQuery =
          !search ||
          `${product.name} ${product.origin} ${product.category}`
            .toLowerCase()
            .includes(search);
        return matchesCategory && matchesQuery;
      }),
    [products, category, query],
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshProducts();
    setRefreshing(false);
  };

  const openProduct = (product: Product) =>
    navigation.navigate("ProductDetails", { productId: product.id });
  return (
    <SafeAreaView edges={["top"]} style={styles.safe}>
      <FlatList
        key={`shop-grid-${columnCount}`}
        data={filtered}
        keyExtractor={(item) => item.id}
        numColumns={columnCount}
        columnWrapperStyle={styles.columns}
        contentContainerStyle={[
          styles.listContent,
          desktopWeb && styles.listContentDesktop,
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void onRefresh();
            }}
            tintColor={colors.forest}
          />
        }
        ListHeaderComponent={
          <View>
            <View style={styles.headingRow}>
              <View>
                <Text style={styles.eyebrow}>THE CEYLON LEAF COLLECTION</Text>
                <Text style={styles.title}>Find your tea.</Text>
              </View>
              <View style={styles.countBubble}>
                <Text style={styles.countNumber}>{products.length}</Text>
                <Text style={styles.countLabel}>BLENDS</Text>
              </View>
            </View>
            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={19} color={colors.muted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search teas or regions"
                placeholderTextColor="#98A29B"
                style={styles.searchInput}
                returnKeyType="search"
                accessibilityLabel="Search products"
              />
              {query.length > 0 ? (
                <TouchableOpacity onPress={() => setQuery("")}>
                  <Ionicons
                    name="close-circle"
                    size={18}
                    color={colors.muted}
                  />
                </TouchableOpacity>
              ) : null}
            </View>
            <View style={styles.chipRail}>
              {categories.map((item) => {
                const active = item === category;
                return (
                  <TouchableOpacity
                    key={item}
                    onPress={() => setCategory(item)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[styles.chipText, active && styles.chipTextActive]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={styles.resultRow}>
              <Text style={styles.resultText}>
                {filtered.length} {filtered.length === 1 ? "blend" : "blends"}{" "}
                to explore
              </Text>
              <View style={styles.islandTag}>
                <Ionicons name="leaf-outline" size={12} color={colors.leaf} />
                <Text style={styles.islandTagText}>FROM SRI LANKA</Text>
              </View>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            onPress={() => openProduct(item)}
            onAdd={addToCart}
            style={{ flexGrow: 0, flexShrink: 0, width: cardWidth }}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="leaf-outline" size={30} color={colors.leaf} />
            <Text style={styles.emptyTitle}>No tea found</Text>
            <Text style={styles.emptyBody}>
              Try a different search or category.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  listContent: { width: "100%", paddingHorizontal: 18, paddingBottom: 24 },
  listContentDesktop: {
    maxWidth: 1320,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  headingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 17,
    marginBottom: 18,
  },
  eyebrow: {
    color: colors.leaf,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.3,
    marginBottom: 7,
  },
  title: {
    color: colors.ink,
    fontSize: 29,
    lineHeight: 34,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  countBubble: {
    width: 55,
    height: 55,
    borderRadius: 19,
    backgroundColor: colors.leafPale,
    alignItems: "center",
    justifyContent: "center",
  },
  countNumber: { color: colors.forest, fontSize: 17, fontWeight: "900" },
  countLabel: {
    color: colors.muted,
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginTop: 1,
  },
  searchBox: {
    minHeight: 50,
    backgroundColor: colors.paper,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 13,
    paddingVertical: 11,
  },
  chipRail: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 15 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: "#EFEDE6",
    borderWidth: 1,
    borderColor: "transparent",
  },
  chipActive: { backgroundColor: colors.forest, borderColor: colors.forest },
  chipText: { color: colors.muted, fontSize: 11, fontWeight: "700" },
  chipTextActive: { color: colors.paper },
  resultRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 18,
    marginBottom: 12,
  },
  resultText: { color: colors.text, fontSize: 12, fontWeight: "700" },
  islandTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.leafPale,
  },
  islandTagText: {
    color: colors.forest,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 0.65,
  },
  columns: {
    gap: 14,
    marginBottom: 14,
    alignItems: "flex-start",
    justifyContent: "flex-start",
  },
  empty: {
    marginTop: 45,
    alignItems: "center",
    backgroundColor: colors.paper,
    padding: 28,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
  },
  emptyTitle: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: "800",
    marginTop: 10,
  },
  emptyBody: { color: colors.muted, fontSize: 12, marginTop: 5 },
});
