import AsyncStorage from '@react-native-async-storage/async-storage';
import { toByteArray } from 'base64-js';
import type { ImagePickerAsset } from 'expo-image-picker';
import { SEED_PRODUCTS } from '../data/seedProducts';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { CustomerDetails, OrderSummary, OrderStatus, Product, ProductDraft } from '../types';

const LOCAL_PRODUCTS_KEY = '@ceylonleaf/local-products-v1';
const PRODUCT_IMAGE_BUCKET = 'product-images';
const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_PRODUCT_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const slugify = (value: string) =>
  value.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const fromRow = (row: Record<string, unknown>): Product => ({
  id: String(row.id),
  slug: String(row.slug ?? ''),
  name: String(row.name ?? ''),
  category: String(row.category ?? 'Tea'),
  origin: String(row.origin ?? 'Sri Lanka'),
  description: String(row.description ?? ''),
  priceLkr: Number(row.price_lkr ?? 0),
  imageUrl: String(row.image_url ?? ''),
  stock: Number(row.stock ?? 0),
  featured: Boolean(row.featured),
  brewGuide: String(row.brew_guide ?? ''),
});

const toRow = (product: ProductDraft) => ({
  slug: product.slug || `${slugify(product.name)}-${Date.now().toString(36)}`,
  name: product.name.trim(),
  category: product.category.trim(),
  origin: product.origin.trim(),
  description: product.description.trim(),
  price_lkr: Math.max(0, Math.round(product.priceLkr)),
  image_url: product.imageUrl.trim(),
  stock: Math.max(0, Math.floor(product.stock)),
  featured: Boolean(product.featured),
  brew_guide: product.brewGuide.trim(),
  is_active: true,
});

function imageContentType(asset: ImagePickerAsset): string {
  // Expo ImagePicker returns its native base64 payload as JPEG, even when the
  // original library item used a different format. Web uploads use the original File.
  if (asset.base64 && !asset.file) return 'image/jpeg';
  const mimeType = (asset.mimeType || asset.file?.type || '').toLowerCase();
  if (mimeType === 'image/jpg') return 'image/jpeg';
  if (ALLOWED_PRODUCT_IMAGE_TYPES.has(mimeType)) return mimeType;
  const filename = `${asset.fileName ?? ''} ${asset.uri}`.toLowerCase();
  if (filename.includes('.png')) return 'image/png';
  if (filename.includes('.webp')) return 'image/webp';
  if (filename.includes('.jpg') || filename.includes('.jpeg')) return 'image/jpeg';
  return mimeType;
}

export async function uploadProductImage(asset: ImagePickerAsset): Promise<string> {
  if (!supabase || !isSupabaseConfigured) throw new Error('Connect Supabase before uploading product images.');
  const contentType = imageContentType(asset);
  if (!ALLOWED_PRODUCT_IMAGE_TYPES.has(contentType)) {
    throw new Error('Choose a JPG, PNG, or WebP product image. HEIC and other formats are not supported yet.');
  }
  const size = asset.fileSize ?? asset.file?.size;
  if (size && size > MAX_PRODUCT_IMAGE_BYTES) {
    throw new Error('Please choose an image smaller than 5 MB.');
  }

  let body: Blob | Uint8Array;
  if (asset.file) {
    body = asset.file;
  } else if (asset.base64) {
    body = toByteArray(asset.base64);
  } else {
    const response = await fetch(asset.uri);
    if (!response.ok) throw new Error('The selected image could not be read from this device.');
    body = await response.blob();
  }

  const extension = contentType === 'image/jpeg' ? 'jpg' : contentType === 'image/png' ? 'png' : 'webp';
  const objectPath = `products/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${extension}`;
  const { error } = await supabase.storage.from(PRODUCT_IMAGE_BUCKET).upload(objectPath, body, {
    contentType,
    cacheControl: '3600',
    upsert: false,
  });
  if (error) {
    if (/bucket.*not found/i.test(error.message)) {
      throw new Error('The product-images Storage bucket is not set up yet. Follow the Product image upload section in README.md.');
    }
    throw error;
  }
  return supabase.storage.from(PRODUCT_IMAGE_BUCKET).getPublicUrl(objectPath).data.publicUrl;
}

export async function removeProductImage(imageUrl: string): Promise<void> {
  if (!supabase || !isSupabaseConfigured || !imageUrl) return;
  const projectUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  if (!projectUrl) return;
  try {
    const image = new URL(imageUrl);
    const bucketRoot = new URL(`${projectUrl.replace(/\/$/, '')}/storage/v1/object/public/${PRODUCT_IMAGE_BUCKET}/`);
    if (image.origin !== bucketRoot.origin || !image.pathname.startsWith(bucketRoot.pathname)) return;
    const objectPath = image.pathname.slice(bucketRoot.pathname.length).split('/').map((part) => decodeURIComponent(part)).join('/');
    if (!objectPath) return;
    const { error } = await supabase.storage.from(PRODUCT_IMAGE_BUCKET).remove([objectPath]);
    if (error) throw error;
  } catch {
    // Product data must remain usable if an old image is already missing or cannot be cleaned up.
  }
}

export async function loadLocalProducts(): Promise<Product[]> {
  const raw = await AsyncStorage.getItem(LOCAL_PRODUCTS_KEY);
  if (!raw) return SEED_PRODUCTS;
  try {
    const parsed = JSON.parse(raw) as Product[];
    return Array.isArray(parsed) ? parsed : SEED_PRODUCTS;
  } catch {
    return SEED_PRODUCTS;
  }
}

async function saveLocalProducts(products: Product[]) {
  await AsyncStorage.setItem(LOCAL_PRODUCTS_KEY, JSON.stringify(products));
}

export async function fetchProducts(): Promise<Product[]> {
  if (!supabase || !isSupabaseConfigured) return loadLocalProducts();
  const { data, error } = await supabase.from('products').select('*').eq('is_active', true).order('featured', { ascending: false }).order('name');
  if (error) throw error;
  return (data ?? []).map((row) => fromRow(row as Record<string, unknown>));
}

export async function createProduct(draft: ProductDraft): Promise<Product> {
  if (supabase && isSupabaseConfigured) {
    const { data, error } = await supabase.from('products').insert(toRow(draft)).select('*').single();
    if (error) throw error;
    return fromRow(data as Record<string, unknown>);
  }

  const products = await loadLocalProducts();
  const created: Product = {
    ...draft,
    id: `local-${Date.now()}`,
    slug: draft.slug || `${slugify(draft.name)}-${Date.now().toString(36)}`,
  };
  await saveLocalProducts([created, ...products]);
  return created;
}

export async function updateProduct(id: string, draft: ProductDraft): Promise<Product> {
  if (supabase && isSupabaseConfigured) {
    const { data: previous, error: previousError } = await supabase.from('products').select('image_url').eq('id', id).maybeSingle();
    if (previousError) throw previousError;
    const { data, error } = await supabase.from('products').update(toRow(draft)).eq('id', id).select('*').single();
    if (error) throw error;
    const updated = fromRow(data as Record<string, unknown>);
    if (previous?.image_url && previous.image_url !== updated.imageUrl) await removeProductImage(String(previous.image_url));
    return updated;
  }

  const products = await loadLocalProducts();
  const updated: Product = { ...draft, id, slug: draft.slug || slugify(draft.name) };
  const next = products.map((product) => product.id === id ? updated : product);
  await saveLocalProducts(next);
  return updated;
}

export async function deleteProduct(id: string): Promise<void> {
  if (supabase && isSupabaseConfigured) {
    const { data: existing, error: readError } = await supabase.from('products').select('image_url').eq('id', id).maybeSingle();
    if (readError) throw readError;
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw error;
    if (existing?.image_url) await removeProductImage(String(existing.image_url));
    return;
  }
  const products = await loadLocalProducts();
  await saveLocalProducts(products.filter((product) => product.id !== id));
}

export async function signInAdmin(email: string, password: string): Promise<void> {
  if (!supabase || !isSupabaseConfigured) throw new Error('Supabase is not configured.');
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  const authorized = await isAdminSessionActive();
  if (!authorized) {
    await supabase.auth.signOut();
    throw new Error('This account is not authorized to manage the Ceylon Leaf catalogue.');
  }
}

export async function signOutAdmin(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function isAdminSessionActive(): Promise<boolean> {
  if (!supabase || !isSupabaseConfigured) return false;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return false;
  const membership = await supabase.from('admins').select('user_id').eq('user_id', data.user.id).maybeSingle();
  return !membership.error && Boolean(membership.data);
}

export async function sendOrderToBackend(
  customer: CustomerDetails,
  items: { product: Product; quantity: number }[],
): Promise<string> {
  if (!supabase || !isSupabaseConfigured) return `DEMO-${Date.now().toString(36).toUpperCase()}`;
  const { data, error } = await supabase.rpc('place_order', {
    p_customer_name: customer.customerName.trim(),
    p_phone: customer.phone.trim(),
    p_address: customer.address.trim(),
    p_items: items.map(({ product, quantity }) => ({ product_id: product.id, quantity })),
  });
  if (error) throw error;
  return String(data);
}

function mapOrderRow(row: Record<string, unknown>): OrderSummary {
  const rawItems = Array.isArray(row.order_items) ? row.order_items as Record<string, unknown>[] : [];
  const items = rawItems.map((line) => {
    const id = String(line.product_id ?? line.id ?? 'saved-order-item');
    const name = String(line.product_name ?? 'Ceylon Leaf tea');
    const priceLkr = Number(line.unit_price_lkr ?? 0);
    const product: Product = {
      id, slug: '', name, category: 'Tea', origin: 'Sri Lanka', description: '',
      priceLkr, imageUrl: '', stock: 0, featured: false, brewGuide: '',
    };
    return { product, quantity: Number(line.quantity ?? 1) };
  });
  const allowedStatuses: OrderStatus[] = ['Received', 'Preparing', 'Delivered'];
  const rawStatus = String(row.status ?? 'Received');
  return {
    id: String(row.id),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    customerName: String(row.customer_name ?? ''),
    items,
    subtotalLkr: Number(row.subtotal_lkr ?? 0),
    deliveryLkr: Number(row.delivery_lkr ?? 0),
    totalLkr: Number(row.total_lkr ?? 0),
    status: allowedStatuses.includes(rawStatus as OrderStatus) ? rawStatus as OrderStatus : 'Received',
    paymentMethod: 'Cash on delivery',
  };
}

const customerOrderSelect = 'id, created_at, customer_name, subtotal_lkr, delivery_lkr, total_lkr, status, order_items(id, product_id, product_name, unit_price_lkr, quantity)';

export async function fetchCustomerOrders(): Promise<OrderSummary[]> {
  if (!supabase || !isSupabaseConfigured) return [];
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return [];
  const { data, error } = await supabase.from('orders').select(customerOrderSelect)
    .eq('user_id', userData.user.id).order('created_at', { ascending: false }).limit(50);
  if (error) throw error;
  return (data ?? []).map((row) => mapOrderRow(row as unknown as Record<string, unknown>));
}

