import React from "react";
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import {
  createBottomTabNavigator,
  type BottomTabBarProps,
} from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useShop } from "../context/ShopContext";
import { colors } from "../theme";
import AdminScreen from "../screens/AdminScreen";
import AuthScreen from "../screens/AuthScreen";
import CartScreen from "../screens/CartScreen";
import CheckoutScreen from "../screens/CheckoutScreen";
import HomeScreen from "../screens/HomeScreen";
import OrdersScreen from "../screens/OrdersScreen";
import ProductDetailsScreen from "../screens/ProductDetailsScreen";
import ProfileScreen from "../screens/ProfileScreen";
import ShopScreen from "../screens/ShopScreen";
import { RootStackParamList, TabParamList } from "./types";

const Tabs = createBottomTabNavigator<TabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

const tabIcons: Record<
  keyof TabParamList,
  {
    active: keyof typeof Ionicons.glyphMap;
    inactive: keyof typeof Ionicons.glyphMap;
  }
> = {
  Home: { active: "home", inactive: "home-outline" },
  Shop: { active: "grid", inactive: "grid-outline" },
  Cart: { active: "bag-handle", inactive: "bag-handle-outline" },
  Orders: { active: "receipt", inactive: "receipt-outline" },
  Profile: { active: "person", inactive: "person-outline" },
};

function MainTabs() {
  const { cartCount } = useShop();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const desktopWeb = Platform.OS === "web" && width >= 960;

  return (
    <Tabs.Navigator
      tabBar={
        desktopWeb
          ? (props) => <DesktopNavigationBar {...props} cartCount={cartCount} />
          : undefined
      }
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarPosition: desktopWeb ? "top" : "bottom",
        tabBarLabelPosition: "below-icon",
        tabBarActiveTintColor: colors.forest,
        tabBarInactiveTintColor: "#9BA59D",
        tabBarStyle: desktopWeb
          ? undefined
          : {
              height: 66 + insets.bottom,
              paddingTop: 7,
              paddingBottom: 7 + insets.bottom,
              backgroundColor: colors.paper,
              borderTopColor: colors.line,
              borderTopWidth: StyleSheet.hairlineWidth,
              elevation: 0,
              shadowColor: "#18372C",
              shadowOffset: { width: 0, height: -4 },
              shadowOpacity: 0.035,
              shadowRadius: 10,
            },
        tabBarItemStyle: { paddingTop: 1 },
        tabBarLabelStyle: { fontSize: 9, fontWeight: "800", marginTop: 2 },
        tabBarHideOnKeyboard: true,
        tabBarIcon: ({ color, size, focused }) => {
          const item = tabIcons[route.name as keyof TabParamList];
          return (
            <View
              style={[styles.tabIconWrap, focused && styles.tabIconWrapActive]}
            >
              <Ionicons
                name={focused ? item.active : item.inactive}
                size={size - 2}
                color={color}
              />
            </View>
          );
        },
      })}
    >
      <Tabs.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: "Home" }}
      />
      <Tabs.Screen
        name="Shop"
        component={ShopScreen}
        options={{ title: "Shop" }}
      />
      <Tabs.Screen
        name="Cart"
        component={CartScreen}
        options={{
          title: "Bag",
          tabBarBadge: cartCount > 0 ? cartCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.gold,
            color: colors.paper,
            fontSize: 9,
          },
        }}
      />
      <Tabs.Screen
        name="Orders"
        component={OrdersScreen}
        options={{ title: "Orders" }}
      />
      <Tabs.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: "Profile" }}
      />
    </Tabs.Navigator>
  );
}

type DesktopNavigationBarProps = BottomTabBarProps & { cartCount: number };

function DesktopNavigationBar({
  state,
  navigation,
  cartCount,
}: DesktopNavigationBarProps) {
  const activeRoute = state.routes[state.index]?.name;
  const desktopItems: { name: keyof TabParamList; label: string }[] = [
    { name: "Home", label: "Home" },
    { name: "Shop", label: "Shop" },
    { name: "Orders", label: "Orders" },
    { name: "Profile", label: "Profile" },
  ];

  const navigateTo = (name: keyof TabParamList) => {
    const target = state.routes.find((route) => route.name === name);
    if (!target) return;
    const event = navigation.emit({
      type: "tabPress",
      target: target.key,
      canPreventDefault: true,
    });
    if (activeRoute !== name && !event.defaultPrevented)
      navigation.navigate(name);
  };

  return (
    <View style={styles.desktopBar}>
      <View style={styles.desktopBarInner}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Ceylon Leaf home"
          activeOpacity={0.84}
          onPress={() => navigateTo("Home")}
          style={styles.desktopBrand}
        >
          <View style={styles.desktopBrandMark}>
            <Ionicons name="leaf" size={20} color={colors.paper} />
          </View>
          <View style={styles.desktopBrandCopy}>
            <Text style={styles.desktopBrandName}>ceylon leaf</Text>
            <Text style={styles.desktopBrandCaption}>A slower kind of tea</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.desktopLinks}>
          {desktopItems.map((item) => {
            const focused = activeRoute === item.name;
            const icon = tabIcons[item.name];
            return (
              <TouchableOpacity
                key={item.name}
                accessibilityRole="button"
                accessibilityState={{ selected: focused }}
                onPress={() => navigateTo(item.name)}
                activeOpacity={0.82}
                style={[
                  styles.desktopLink,
                  focused && styles.desktopLinkActive,
                ]}
              >
                <Ionicons
                  name={focused ? icon.active : icon.inactive}
                  size={17}
                  color={focused ? colors.forest : colors.muted}
                />
                <Text
                  style={[
                    styles.desktopLinkText,
                    focused && styles.desktopLinkTextActive,
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`Open shopping bag${cartCount > 0 ? `, ${cartCount} items` : ""}`}
          accessibilityState={{ selected: activeRoute === "Cart" }}
          onPress={() => navigateTo("Cart")}
          activeOpacity={0.84}
          style={[
            styles.desktopBagButton,
            activeRoute === "Cart" && styles.desktopBagButtonActive,
          ]}
        >
          <Ionicons
            name={activeRoute === "Cart" ? "bag-handle" : "bag-handle-outline"}
            size={19}
            color={activeRoute === "Cart" ? colors.paper : colors.forest}
          />
          <Text
            style={[
              styles.desktopBagLabel,
              activeRoute === "Cart" && styles.desktopBagLabelActive,
            ]}
          >
            Bag
          </Text>
          {cartCount > 0 ? (
            <View style={styles.desktopBagBadge}>
              <Text style={styles.desktopBagBadgeText}>
                {cartCount > 9 ? "9+" : cartCount}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function RootNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.cream },
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="Tabs" component={MainTabs} />
      <Stack.Screen name="ProductDetails" component={ProductDetailsScreen} />
      <Stack.Screen
        name="Checkout"
        component={CheckoutScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen name="Auth" component={AuthScreen} />
      <Stack.Screen name="Admin" component={AdminScreen} />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  desktopBar: {
    width: "100%",
    minHeight: 76,
    backgroundColor: colors.paper,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
    zIndex: 20,
  },
  desktopBarInner: {
    width: "100%",
    maxWidth: 1320,
    minHeight: 76,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 30,
  },
  desktopBrand: {
    width: 220,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  desktopBrandMark: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.forest,
    alignItems: "center",
    justifyContent: "center",
  },
  desktopBrandCopy: { flex: 1 },
  desktopBrandName: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: -0.35,
  },
  desktopBrandCaption: { color: colors.muted, fontSize: 10, marginTop: 2 },
  desktopLinks: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  desktopLink: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 14,
    borderRadius: 13,
  },
  desktopLinkActive: { backgroundColor: colors.leafPale },
  desktopLinkText: { color: colors.muted, fontSize: 12, fontWeight: "800" },
  desktopLinkTextActive: { color: colors.forest },
  desktopBagButton: {
    position: "relative",
    minWidth: 76,
    height: 43,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    marginLeft: 14,
    paddingHorizontal: 13,
    borderRadius: 13,
    backgroundColor: "#F2F4EF",
    borderWidth: 1,
    borderColor: colors.line,
  },
  desktopBagButtonActive: {
    backgroundColor: colors.forest,
    borderColor: colors.forest,
  },
  desktopBagLabel: { color: colors.forest, fontSize: 12, fontWeight: "800" },
  desktopBagLabelActive: { color: colors.paper },
  desktopBagBadge: {
    position: "absolute",
    right: -5,
    top: -5,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  desktopBagBadgeText: { color: colors.paper, fontSize: 9, fontWeight: "900" },
  tabIconWrap: {
    width: 42,
    height: 28,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  tabIconWrapActive: { backgroundColor: colors.leafPale },
});
