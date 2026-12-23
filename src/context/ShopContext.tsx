import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Session, User } from "@supabase/supabase-js";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { SEED_PRODUCTS } from "../data/seedProducts";
import { getAuthRedirectUrl } from "../lib/authRedirect";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import {
  createProduct as createProductRecord,
  deleteProduct as deleteProductRecord,
  fetchProducts,
  isAdminSessionActive,
  loadLocalProducts,
  sendOrderToBackend,
  signInAdmin as signInAdminService,
  signOutAdmin as signOutAdminService,
  updateProduct as updateProductRecord,
  fetchCustomerOrders,
} from "../services/shopService";
import {
  BackendMode,
  CartLine,
  CustomerDetails,
  OrderSummary,
  Product,
  ProductDraft,
} from "../types";

const CART_KEY = "@ceylonleaf/cart-v1";
const ORDERS_KEY = "@ceylonleaf/orders-v1";
const DELIVERY_FEE_LKR = 350;
const FREE_DELIVERY_FROM_LKR = 5000;

type ShopContextValue = {
  products: Product[];
  cart: CartLine[];
  orders: OrderSummary[];
  backendMode: BackendMode;
  backendMessage: string;
  adminAuthenticated: boolean;
  user: User | null;
  authLoading: boolean;
  cartCount: number;
  subtotalLkr: number;
  deliveryLkr: number;
  totalLkr: number;
  refreshProducts: () => Promise<void>;
  addToCart: (product: Product) => Promise<void>;
  setCartQuantity: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  placeOrder: (customer: CustomerDetails) => Promise<OrderSummary>;
  signUpCustomer: (
    fullName: string,
    email: string,
    password: string,
  ) => Promise<{ requiresEmailConfirmation: boolean }>;
  signInCustomer: (email: string, password: string) => Promise<void>;
  signOutCustomer: () => Promise<void>;
  refreshCustomerOrders: () => Promise<void>;
  createProduct: (draft: ProductDraft) => Promise<Product>;
  updateProduct: (id: string, draft: ProductDraft) => Promise<Product>;
  deleteProduct: (id: string) => Promise<void>;
  signInAdmin: (email: string, password: string) => Promise<void>;
  enterLocalAdminPreview: () => void;
  signOutAdmin: () => Promise<void>;
};

const ShopContext = createContext<ShopContextValue | undefined>(undefined);

async function saveJson(key: string, value: unknown) {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [backendMode, setBackendMode] = useState<BackendMode>("loading");
  const [backendMessage, setBackendMessage] = useState("");
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const refreshProducts = useCallback(async () => {
    try {
      const result = await fetchProducts();
      setProducts(result);
      setBackendMode(isSupabaseConfigured ? "connected" : "demo");
      setBackendMessage(
        isSupabaseConfigured
          ? "Live Supabase catalogue"
          : "Preview data stored on this device",
      );
    } catch (error) {
      const fallback = await loadLocalProducts().catch(() => SEED_PRODUCTS);
      setProducts(fallback);
      setBackendMode("error");
      setBackendMessage(
        error instanceof Error
          ? error.message
          : "Could not load the online catalogue. Showing preview products.",
      );
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const hydrate = async () => {
      try {
        const [cartRaw, ordersRaw] = await Promise.all([
          AsyncStorage.getItem(CART_KEY),
          AsyncStorage.getItem(ORDERS_KEY),
        ]);
        if (mounted && cartRaw) setCart(JSON.parse(cartRaw) as CartLine[]);
        if (mounted && ordersRaw)
          setOrders(JSON.parse(ordersRaw) as OrderSummary[]);
      } catch {
        // A bad or old local cache should not prevent the shop from opening.
      }

      try {
        const result = await fetchProducts();
        if (mounted) {
          setProducts(result);
          setBackendMode(isSupabaseConfigured ? "connected" : "demo");
          setBackendMessage(
            isSupabaseConfigured
              ? "Live Supabase catalogue"
              : "Preview data stored on this device",
          );
        }
      } catch (error) {
        const fallback = await loadLocalProducts().catch(() => SEED_PRODUCTS);
        if (mounted) {
          setProducts(fallback);
          setBackendMode("error");
          setBackendMessage(
            error instanceof Error
              ? error.message
              : "Could not reach Supabase. Showing preview products.",
          );
        }
      }

      const hasSession = await isAdminSessionActive().catch(() => false);
      if (mounted) setAdminAuthenticated(hasSession);
    };
    void hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) {
      setAuthLoading(false);
      return undefined;
    }
    let mounted = true;
    const syncSession = async (session: Session | null) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      setAuthLoading(false);
      if (!session?.user) {
        setAdminAuthenticated(false);
        setOrders([]);
        return;
      }
      const [isAdmin, accountOrders] = await Promise.all([
        isAdminSessionActive().catch(() => false),
        fetchCustomerOrders().catch(() => []),
      ]);
      if (mounted) {
        setAdminAuthenticated(isAdmin);
        setOrders(accountOrders);
      }
    };
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
      if (!session) {
        setAdminAuthenticated(false);
        setOrders([]);
      } else {
        // Defer data queries until Supabase has finished its auth-state callback.
        setTimeout(() => {
          void syncSession(session);
        }, 0);
      }
    });
    void supabase.auth
      .getSession()
      .then(({ data }) => syncSession(data.session))
      .catch(() => setAuthLoading(false));
    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const persistCart = useCallback(async (next: CartLine[]) => {
    setCart(next);
    await saveJson(CART_KEY, next);
  }, []);

  const addToCart = useCallback(
    async (product: Product) => {
      if (product.stock < 1)
        throw new Error("This item is currently out of stock.");
      const current = cart.find((line) => line.product.id === product.id);
      const next = current
        ? cart.map((line) =>
            line.product.id === product.id
              ? {
                  ...line,
                  quantity: Math.min(
                    line.quantity + 1,
                    Math.max(1, product.stock),
                  ),
                }
              : line,
          )
        : [...cart, { product, quantity: 1 }];
      await persistCart(next);
    },
    [cart, persistCart],
  );

  const setCartQuantity = useCallback(
    async (productId: string, quantity: number) => {
      if (quantity <= 0) {
        await persistCart(cart.filter((line) => line.product.id !== productId));
        return;
      }
      const next = cart.map((line) => {
        if (line.product.id !== productId) return line;
        return {
          ...line,
          quantity: Math.min(quantity, Math.max(1, line.product.stock)),
        };
      });
      await persistCart(next);
    },
    [cart, persistCart],
  );

  const removeFromCart = useCallback(
    async (productId: string) => {
      await persistCart(cart.filter((line) => line.product.id !== productId));
    },
    [cart, persistCart],
  );

  const createProduct = useCallback(async (draft: ProductDraft) => {
    const created = await createProductRecord(draft);
    setProducts((current) => [created, ...current]);
    return created;
  }, []);

  const updateProduct = useCallback(async (id: string, draft: ProductDraft) => {
    const updated = await updateProductRecord(id, draft);
    setProducts((current) =>
      current.map((item) => (item.id === id ? updated : item)),
    );
    setCart((current) =>
      current.map((line) =>
        line.product.id === id ? { ...line, product: updated } : line,
      ),
    );
    return updated;
  }, []);

  const deleteProduct = useCallback(async (id: string) => {
    await deleteProductRecord(id);
    setProducts((current) => current.filter((item) => item.id !== id));
    setCart((current) => current.filter((line) => line.product.id !== id));
  }, []);

  const placeOrder = useCallback(
    async (customer: CustomerDetails) => {
      if (cart.length === 0)
        throw new Error(
          "Your bag is empty. Add a product before checking out.",
        );
      const subtotal = cart.reduce(
        (sum, line) => sum + line.product.priceLkr * line.quantity,
        0,
      );
      const delivery =
        subtotal >= FREE_DELIVERY_FROM_LKR ? 0 : DELIVERY_FEE_LKR;
      const backendId = await sendOrderToBackend(customer, cart);
      const order: OrderSummary = {
        id: backendId,
        createdAt: new Date().toISOString(),
        customerName: customer.customerName.trim(),
        items: cart,
        subtotalLkr: subtotal,
        deliveryLkr: delivery,
        totalLkr: subtotal + delivery,
        status: "Received",
        paymentMethod: "Cash on delivery",
      };
      const nextOrders = [order, ...orders];
      setOrders(nextOrders);
      if (!user) await saveJson(ORDERS_KEY, nextOrders);
      await persistCart([]);
      if (user)
        void fetchCustomerOrders()
          .then(setOrders)
          .catch(() => undefined);
      if (isSupabaseConfigured) void refreshProducts();
      return order;
    },
    [cart, orders, user, persistCart, refreshProducts],
  );

  const signUpCustomer = useCallback(
    async (fullName: string, email: string, password: string) => {
      if (!supabase || !isSupabaseConfigured)
        throw new Error("Connect Supabase before creating an account.");
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: getAuthRedirectUrl(),
        },
      });
      if (error) throw error;
      if (data.session) setUser(data.session.user);
      return { requiresEmailConfirmation: !data.session };
    },
    [],
  );

  const signInCustomer = useCallback(
    async (email: string, password: string) => {
      if (!supabase || !isSupabaseConfigured)
        throw new Error("Connect Supabase before signing in.");
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) throw error;
    },
    [],
  );

  const signOutCustomer = useCallback(async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }, []);

  const refreshCustomerOrders = useCallback(async () => {
    if (!user) return;
    const accountOrders = await fetchCustomerOrders();
    setOrders(accountOrders);
  }, [user]);

  const signInAdmin = useCallback(async (email: string, password: string) => {
    await signInAdminService(email, password);
    setAdminAuthenticated(true);
  }, []);

  const enterLocalAdminPreview = useCallback(() => {
    setAdminAuthenticated(true);
  }, []);

  const signOutAdmin = useCallback(async () => {
    await signOutAdminService();
    setAdminAuthenticated(false);
  }, []);

  const subtotalLkr = useMemo(
    () =>
      cart.reduce(
        (sum, line) => sum + line.product.priceLkr * line.quantity,
        0,
      ),
    [cart],
  );
  const deliveryLkr =
    subtotalLkr === 0 || subtotalLkr >= FREE_DELIVERY_FROM_LKR
      ? 0
      : DELIVERY_FEE_LKR;
  const cartCount = useMemo(
    () => cart.reduce((sum, line) => sum + line.quantity, 0),
    [cart],
  );

  const value = useMemo<ShopContextValue>(
    () => ({
      products,
      cart,
      orders,
      backendMode,
      backendMessage,
      adminAuthenticated,
      user,
      authLoading,
      cartCount,
      subtotalLkr,
      deliveryLkr,
      totalLkr: subtotalLkr + deliveryLkr,
      refreshProducts,
      addToCart,
      setCartQuantity,
      removeFromCart,
      placeOrder,
      signUpCustomer,
      signInCustomer,
      signOutCustomer,
      refreshCustomerOrders,
      createProduct,
      updateProduct,
      deleteProduct,
      signInAdmin,
      enterLocalAdminPreview,
      signOutAdmin,
    }),
    [
      products,
      cart,
      orders,
      backendMode,
      backendMessage,
      adminAuthenticated,
      user,
      authLoading,
      cartCount,
      subtotalLkr,
      deliveryLkr,
      refreshProducts,
      addToCart,
      setCartQuantity,
      removeFromCart,
      placeOrder,
      signUpCustomer,
      signInCustomer,
      signOutCustomer,
      refreshCustomerOrders,
      createProduct,
      updateProduct,
      deleteProduct,
      signInAdmin,
      enterLocalAdminPreview,
      signOutAdmin,
    ],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const value = useContext(ShopContext);
  if (!value) throw new Error("useShop must be used inside ShopProvider.");
  return value;
}
