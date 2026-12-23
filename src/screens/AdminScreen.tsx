import React, { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import type { ImagePickerAsset } from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppButton } from '../components/AppButton';
import { ProductArtwork } from '../components/ProductArtwork';
import { useShop } from '../context/ShopContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { removeProductImage, uploadProductImage } from '../services/shopService';
import { colors, formatLkr, radius } from '../theme';
import { Product, ProductDraft } from '../types';
import { RootStackParamList } from '../navigation/types';

type EditorForm = {
  name: string; category: string; origin: string; description: string;
  priceLkr: string; imageUrl: string; stock: string; featured: boolean; brewGuide: string;
};

const blankForm: EditorForm = {
  name: '', category: 'Black tea', origin: 'Sri Lanka', description: '',
  priceLkr: '', imageUrl: '', stock: '10', featured: false, brewGuide: '',
};

function showMessage(title: string, message: string) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

export default function AdminScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    products, backendMode, backendMessage, adminAuthenticated,
    signInAdmin, enterLocalAdminPreview, signOutAdmin, createProduct, updateProduct, deleteProduct,
  } = useShop();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<EditorForm>(blankForm);
  const [selectedImage, setSelectedImage] = useState<ImagePickerAsset | null>(null);
  const [formError, setFormError] = useState('');
  const { width } = useWindowDimensions();
  const desktopWeb = Platform.OS === 'web' && width >= 900;
  const imagePreviewUri = selectedImage?.uri ?? form.imageUrl;

  const handleSignIn = async () => {
    setAuthError('');
    if (!email.trim() || !password) { setAuthError('Enter your Supabase admin email and password.'); return; }
    setSaving(true);
    try { await signInAdmin(email.trim(), password); }
    catch (error) { setAuthError(error instanceof Error ? error.message : 'Could not sign in.'); }
    finally { setSaving(false); }
  };

  const chooseImage = async () => {
    setFormError('');
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.84,
        base64: Platform.OS !== 'web',
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      const size = asset.fileSize ?? asset.file?.size;
      if (size && size > 5 * 1024 * 1024) {
        setFormError('Please choose an image smaller than 5 MB.');
        return;
      }
      if (asset.type && asset.type !== 'image') {
        setFormError('Choose a still image rather than a video.');
        return;
      }
      setSelectedImage(asset);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'The image picker could not be opened. Please try again.');
    }
  };

  const removeImageFromForm = () => {
    setSelectedImage(null);
    setForm((current) => ({ ...current, imageUrl: '' }));
    setFormError('');
  };

  const openCreate = () => {
    setEditingProduct(null);
    setForm(blankForm);
    setSelectedImage(null);
    setFormError('');
    setEditorOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditingProduct(product);
    setForm({
      name: product.name, category: product.category, origin: product.origin,
      description: product.description, priceLkr: String(product.priceLkr), imageUrl: product.imageUrl,
      stock: String(product.stock), featured: product.featured, brewGuide: product.brewGuide,
    });
    setSelectedImage(null);
    setFormError('');
    setEditorOpen(true);
  };

  const saveProduct = async () => {
    const price = Number(form.priceLkr);
    const stock = Number(form.stock);
    if (form.name.trim().length < 2) { setFormError('Add a product name.'); return; }
    if (!form.category.trim() || !form.origin.trim()) { setFormError('Category and origin are required.'); return; }
    if (!Number.isFinite(price) || price <= 0) { setFormError('Enter a price greater than zero.'); return; }
    if (!Number.isInteger(stock) || stock < 0) { setFormError('Stock must be a whole number (zero or more).'); return; }
    if (form.description.trim().length < 10) { setFormError('Add a short product description.'); return; }
    setSaving(true);
    setFormError('');
    let uploadedImageUrl: string | null = null;
    try {
      let imageUrl = form.imageUrl.trim();
      if (selectedImage) {
        uploadedImageUrl = await uploadProductImage(selectedImage);
        imageUrl = uploadedImageUrl;
      }
      const draft: ProductDraft = {
        id: editingProduct?.id,
        slug: editingProduct?.slug ?? '',
        name: form.name.trim(), category: form.category.trim(), origin: form.origin.trim(),
        description: form.description.trim(), priceLkr: price, imageUrl,
        stock, featured: form.featured,
        brewGuide: form.brewGuide.trim() || 'Steep in hot water and adjust the brewing time to taste.',
      };
      if (editingProduct) await updateProduct(editingProduct.id, draft);
      else await createProduct(draft);
      setSelectedImage(null);
      setEditorOpen(false);
    } catch (error) {
      if (uploadedImageUrl) await removeProductImage(uploadedImageUrl);
      setFormError(error instanceof Error ? error.message : 'Could not save product. Check your backend and admin permissions.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (product: Product) => {
    const remove = async () => {
      try { await deleteProduct(product.id); }
      catch (error) { showMessage('Could not remove product', error instanceof Error ? error.message : 'Please check your backend setup.'); }
    };

    // React Native Web does not implement Alert.alert, so use the browser's
    // native confirmation dialog for desktop/web deletes.
    if (Platform.OS === 'web') {
      const confirmed = typeof window !== 'undefined'
        && window.confirm(`Remove product?\n\n${product.name} will be removed from the catalogue.`);
      if (confirmed) void remove();
      return;
    }

    Alert.alert('Remove product?', `${product.name} will be removed from the catalogue.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => { void remove(); } },
    ]);
  };

  const handleSignOut = async () => {
    try { await signOutAdmin(); }
    catch (error) { showMessage('Sign out issue', error instanceof Error ? error.message : 'Please try again.'); }
  };

  if (!adminAuthenticated) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={styles.safe}>
        <ScrollView contentContainerStyle={[styles.authContent, desktopWeb && styles.authContentDesktop]} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}><Ionicons name="arrow-back" size={20} color={colors.ink} /></TouchableOpacity>
          <View style={styles.authIcon}><Ionicons name="lock-closed-outline" size={25} color={colors.forest} /></View>
          <Text style={styles.eyebrow}>CEYLON LEAF · INVENTORY</Text>
          <Text style={styles.authTitle}>Shop management</Text>
          <Text style={styles.authSubtitle}>Sign in with your Supabase admin account to create, update, and remove products.</Text>

          {isSupabaseConfigured ? (
            <View style={styles.authCard}>
              <Text style={styles.fieldLabel}>Admin email</Text>
              <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" placeholderTextColor="#9BA49D" style={styles.input} />
              <Text style={[styles.fieldLabel, { marginTop: 13 }]}>Password</Text>
              <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="Supabase Auth password" placeholderTextColor="#9BA49D" style={styles.input} />
              {authError ? <Text style={styles.errorText}>{authError}</Text> : null}
              <AppButton title="Sign in to manage products" onPress={() => { void handleSignIn(); }} loading={saving} style={styles.signInButton} />
              <Text style={styles.authHint}>If sign-in works but writes fail, add this user’s Auth UUID to the public.admins table in Supabase.</Text>
            </View>
          ) : (
            <View style={styles.authCard}>
              <View style={styles.previewFlag}><Ionicons name="phone-portrait-outline" size={15} color={colors.gold} /><Text style={styles.previewFlagText}>LOCAL PREVIEW</Text></View>
              <Text style={styles.previewTitle}>Try the CRUD screens</Text>
              <Text style={styles.authHint}>This preview stores product changes on this device only. Configure Supabase before recording the live backend CRUD demonstration.</Text>
              <AppButton title="Open local CRUD preview" onPress={enterLocalAdminPreview} style={styles.signInButton} />
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safe}>
      <View style={[styles.adminHeader, desktopWeb && styles.adminHeaderDesktop]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}><Ionicons name="arrow-back" size={20} color={colors.ink} /></TouchableOpacity>
        <View style={styles.adminTitleWrap}><Text style={styles.eyebrow}>INVENTORY</Text><Text style={styles.title}>Products</Text></View>
        <TouchableOpacity onPress={() => { void handleSignOut(); }} style={styles.signOutButton}><Ionicons name="log-out-outline" size={17} color={colors.muted} /><Text style={styles.signOutText}>Exit</Text></TouchableOpacity>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.adminContent, desktopWeb && styles.adminContentDesktop]}>
        <View style={[styles.modeBanner, backendMode === 'connected' ? styles.liveBanner : styles.previewBanner]}>
          <Ionicons name={backendMode === 'connected' ? 'cloud-done-outline' : 'information-circle-outline'} size={17} color={backendMode === 'connected' ? colors.success : colors.gold} />
          <Text style={[styles.modeText, backendMode === 'connected' ? styles.liveText : styles.previewText]}>{backendMode === 'connected' ? 'Connected to Supabase' : isSupabaseConfigured ? `Backend status: ${backendMessage}` : 'Local-only preview — not a live database write'}</Text>
        </View>
        <View style={styles.adminIntro}><Text style={styles.introTitle}>Manage the collection</Text><Text style={styles.introBody}>Product changes appear in the customer catalogue. Keep stock and descriptions accurate.</Text></View>
        <AppButton title="＋  Add new product" onPress={openCreate} style={styles.addNewButton} />
        <View style={styles.listHeader}><Text style={styles.listHeaderTitle}>{products.length} products</Text><Text style={styles.listHeaderHint}>CREATE · READ · UPDATE · DELETE</Text></View>
        <View style={styles.inventoryList}>
          {products.map((product) => (
            <View key={product.id} style={styles.productRow}>
              <View style={styles.thumb}><ProductArtwork product={product} height={72} /></View>
              <View style={styles.productCopy}><Text numberOfLines={1} style={styles.productName}>{product.name}</Text><Text style={styles.productMeta}>{product.category} · {product.stock} in stock</Text><Text style={styles.productPrice}>{formatLkr(product.priceLkr)}</Text></View>
              <View style={styles.rowActions}>
                <TouchableOpacity accessibilityLabel={`Edit ${product.name}`} style={styles.actionIcon} onPress={() => openEdit(product)}><Ionicons name="create-outline" size={17} color={colors.forest} /></TouchableOpacity>
                <TouchableOpacity accessibilityLabel={`Delete ${product.name}`} style={[styles.actionIcon, styles.deleteAction]} onPress={() => confirmDelete(product)}><Ionicons name="trash-outline" size={16} color={colors.danger} /></TouchableOpacity>
              </View>
            </View>
          ))}
          {products.length === 0 ? <View style={styles.noProducts}><Text style={styles.noProductsText}>No active products yet. Add the first one above.</Text></View> : null}
        </View>
        <Text style={styles.adminFootnote}>Backend writes are protected by the Supabase Row Level Security policies in schema.sql.</Text>
      </ScrollView>

      <Modal visible={editorOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setEditorOpen(false)}>
        <SafeAreaView edges={['top', 'bottom']} style={styles.modalSafe}>
          <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={[styles.modalHeader, desktopWeb && styles.modalHeaderDesktop]}>
              <TouchableOpacity onPress={() => setEditorOpen(false)} style={styles.modalClose}><Ionicons name="close" size={21} color={colors.ink} /></TouchableOpacity>
              <View style={{ flex: 1 }}><Text style={styles.modalEyebrow}>{editingProduct ? 'UPDATE CATALOGUE ITEM' : 'NEW CATALOGUE ITEM'}</Text><Text style={styles.modalTitle}>{editingProduct ? 'Edit product' : 'Add a product'}</Text></View>
              <View style={{ width: 38 }} />
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.formContent, desktopWeb && styles.formContentDesktop]}>
              <View style={styles.formInner}>
                <FormField label="Product name" value={form.name} onChange={(value) => setForm((current) => ({ ...current, name: value }))} placeholder="e.g. Uva Highland Black" />
                <View style={styles.formRow}><View style={styles.formHalf}><FormField label="Category" value={form.category} onChange={(value) => setForm((current) => ({ ...current, category: value }))} placeholder="Black tea" /></View><View style={styles.formHalf}><FormField label="Origin" value={form.origin} onChange={(value) => setForm((current) => ({ ...current, origin: value }))} placeholder="Uva" /></View></View>
                <View style={styles.formRow}><View style={styles.formHalf}><FormField label="Price (LKR)" value={form.priceLkr} onChange={(value) => setForm((current) => ({ ...current, priceLkr: value.replace(/[^0-9]/g, '') }))} placeholder="1450" keyboardType="number-pad" /></View><View style={styles.formHalf}><FormField label="Stock quantity" value={form.stock} onChange={(value) => setForm((current) => ({ ...current, stock: value.replace(/[^0-9]/g, '') }))} placeholder="20" keyboardType="number-pad" /></View></View>

                <View style={styles.imageSection}>
                  <Text style={styles.fieldLabel}>Product image</Text>
                  <View style={styles.imagePickerCard}>
                    {imagePreviewUri ? (
                      <Image source={{ uri: imagePreviewUri }} resizeMode="cover" style={styles.imagePreview} />
                    ) : (
                      <View style={styles.imagePlaceholder}><Ionicons name="image-outline" size={27} color={colors.forest} /><Text style={styles.imagePlaceholderText}>PHOTO</Text></View>
                    )}
                    <View style={styles.imagePickerCopy}>
                      <Text style={styles.imagePickerTitle}>{selectedImage ? 'Image ready to upload' : form.imageUrl ? 'Current product photo' : 'Add a product photo'}</Text>
                      <Text style={styles.imagePickerHint}>{!isSupabaseConfigured ? 'Set up Supabase to enable cloud image uploads.' : 'Choose a clear, landscape product photo.'}</Text>
                      <TouchableOpacity accessibilityRole="button" disabled={!isSupabaseConfigured || saving} onPress={() => { void chooseImage(); }} style={[styles.pickImageButton, (!isSupabaseConfigured || saving) && styles.pickImageButtonDisabled]}>
                        <Ionicons name="cloud-upload-outline" size={15} color={isSupabaseConfigured ? colors.paper : colors.muted} />
                        <Text style={[styles.pickImageButtonText, (!isSupabaseConfigured || saving) && styles.pickImageButtonTextDisabled]}>{selectedImage ? 'Choose another image' : 'Choose image'}</Text>
                      </TouchableOpacity>
                    </View>
                    {imagePreviewUri ? (
                      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Remove product image" disabled={saving} onPress={removeImageFromForm} style={styles.removeImageButton}>
                        <Ionicons name="trash-outline" size={16} color={colors.danger} />
                      </TouchableOpacity>
                    ) : null}
                  </View>
                  <Text style={styles.imageUploadNote}>{!isSupabaseConfigured ? 'Image upload needs the project .env file and a product-images Storage bucket.' : selectedImage ? `${selectedImage.fileName || 'Selected photo'} · uploads when you save · max 5 MB` : 'JPG, PNG, or WebP · up to 5 MB · stored in Supabase Storage'}</Text>
                </View>

                <FormField label="Description" value={form.description} onChange={(value) => setForm((current) => ({ ...current, description: value }))} placeholder="What makes this tea special?" multiline />
                <FormField label="Brewing guide" value={form.brewGuide} onChange={(value) => setForm((current) => ({ ...current, brewGuide: value }))} placeholder="Tea quantity, water temperature and steeping time" multiline />
                <View style={styles.featuredRow}><View style={styles.featuredCopy}><Text style={styles.featuredTitle}>Feature on home screen</Text><Text style={styles.featuredHint}>Show this tea in the favourites section.</Text></View><Switch value={form.featured} onValueChange={(value) => setForm((current) => ({ ...current, featured: value }))} trackColor={{ false: '#D8DDD7', true: '#A6C1A6' }} thumbColor={form.featured ? colors.forest : '#FFFFFF'} /></View>
                {formError ? <View style={styles.formErrorBox}><Ionicons name="alert-circle-outline" size={16} color={colors.danger} /><Text style={styles.formError}>{formError}</Text></View> : null}
                <AppButton title={editingProduct ? 'Save product changes' : 'Create product'} onPress={() => { void saveProduct(); }} loading={saving} style={styles.saveButton} />
                <Text style={styles.formFootnote}>The selected image is uploaded when you save. Use a photo you have permission to publish.</Text>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

type FormFieldProps = {
  label: string; value: string; onChange: (value: string) => void; placeholder?: string;
  keyboardType?: 'default' | 'number-pad'; multiline?: boolean; autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
};

function FormField({ label, value, onChange, placeholder, keyboardType = 'default', multiline, autoCapitalize = 'sentences' }: FormFieldProps) {
  return (
    <View style={styles.formField}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor="#9BA49D" keyboardType={keyboardType} autoCapitalize={autoCapitalize} multiline={multiline} textAlignVertical={multiline ? 'top' : 'center'} style={[styles.input, multiline && styles.multilineInput]} />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  authContent: { paddingHorizontal: 22, paddingTop: 10, paddingBottom: 30 },
  authContentDesktop: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingTop: 28 },
  backButton: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  authIcon: { width: 58, height: 58, borderRadius: 20, backgroundColor: colors.leafPale, alignItems: 'center', justifyContent: 'center', marginTop: 42 },
  eyebrow: { color: colors.leaf, fontSize: 9, fontWeight: '900', letterSpacing: 1.3, marginTop: 18 },
  authTitle: { color: colors.ink, fontSize: 29, lineHeight: 35, fontWeight: '800', letterSpacing: -0.8, marginTop: 7 },
  authSubtitle: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 7, maxWidth: 310 },
  authCard: { backgroundColor: colors.paper, borderRadius: 22, borderWidth: 1, borderColor: colors.line, padding: 17, marginTop: 22 },
  fieldLabel: { color: colors.text, fontSize: 10, fontWeight: '800', marginBottom: 6 },
  input: { minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: '#FBFBF8', color: colors.text, fontSize: 12, paddingHorizontal: 11 },
  errorText: { color: colors.danger, fontSize: 11, lineHeight: 15, marginTop: 10 },
  signInButton: { marginTop: 16 },
  authHint: { color: colors.muted, fontSize: 10, lineHeight: 15, marginTop: 12 },
  previewFlag: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  previewFlagText: { color: colors.gold, fontSize: 8, letterSpacing: 1, fontWeight: '900' },
  previewTitle: { color: colors.ink, fontSize: 16, fontWeight: '800', marginTop: 10 },
  adminHeader: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 14, flexDirection: 'row', alignItems: 'center', gap: 11, borderBottomWidth: 1, borderBottomColor: colors.line },
  adminHeaderDesktop: { width: '100%', maxWidth: 1180, alignSelf: 'center', paddingHorizontal: 30, paddingTop: 18 },
  adminTitleWrap: { flex: 1 },
  title: { color: colors.ink, fontSize: 23, lineHeight: 27, fontWeight: '800', letterSpacing: -0.5, marginTop: 3 },
  signOutButton: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 11, backgroundColor: colors.paper },
  signOutText: { color: colors.muted, fontSize: 10, fontWeight: '800' },
  adminContent: { padding: 18, paddingBottom: 28 },
  adminContentDesktop: { width: '100%', maxWidth: 1180, alignSelf: 'center', paddingHorizontal: 30, paddingTop: 25, paddingBottom: 44 },
  modeBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 11, borderRadius: 12 },
  liveBanner: { backgroundColor: colors.successPale },
  previewBanner: { backgroundColor: colors.goldPale },
  modeText: { flex: 1, fontSize: 10, lineHeight: 14, fontWeight: '700' },
  liveText: { color: colors.success },
  previewText: { color: '#8B642E' },
  adminIntro: { marginTop: 19 },
  introTitle: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  introBody: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 4 },
  addNewButton: { marginTop: 15 },
  listHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 10 },
  listHeaderTitle: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  listHeaderHint: { color: colors.muted, fontSize: 7, fontWeight: '900', letterSpacing: 0.55 },
  inventoryList: { backgroundColor: colors.paper, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  productRow: { flexDirection: 'row', alignItems: 'center', padding: 10, borderBottomWidth: 1, borderBottomColor: colors.line, gap: 10 },
  thumb: { width: 59, overflow: 'hidden', borderRadius: 11 },
  productCopy: { flex: 1 },
  productName: { color: colors.ink, fontSize: 12, fontWeight: '800' },
  productMeta: { color: colors.muted, fontSize: 9, marginTop: 3 },
  productPrice: { color: colors.forest, fontSize: 10, fontWeight: '900', marginTop: 4 },
  rowActions: { gap: 5 },
  actionIcon: { width: 31, height: 31, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.leafPale },
  deleteAction: { backgroundColor: colors.dangerPale },
  noProducts: { padding: 20, alignItems: 'center' },
  noProductsText: { color: colors.muted, fontSize: 11, textAlign: 'center' },
  adminFootnote: { color: colors.muted, fontSize: 9, lineHeight: 14, textAlign: 'center', marginTop: 14, paddingHorizontal: 10 },
  modalSafe: { flex: 1, backgroundColor: colors.cream },
  flex: { flex: 1 },
  modalHeader: { paddingHorizontal: 18, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  modalHeaderDesktop: { width: '100%', maxWidth: 1040, alignSelf: 'center', paddingHorizontal: 24, paddingVertical: 18 },
  modalClose: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line },
  modalEyebrow: { color: colors.leaf, fontSize: 8, fontWeight: '900', letterSpacing: 1 },
  modalTitle: { color: colors.ink, fontSize: 17, fontWeight: '800', marginTop: 3 },
  formContent: { paddingHorizontal: 18, paddingTop: 17, paddingBottom: 32 },
  formContentDesktop: { paddingHorizontal: 30, paddingTop: 24, paddingBottom: 44 },
  formInner: { width: '100%', maxWidth: 960, alignSelf: 'center' },
  imageSection: { marginBottom: 14 },
  imagePickerCard: { minHeight: 102, backgroundColor: colors.paper, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 11 },
  imagePreview: { width: 88, height: 78, borderRadius: 11, backgroundColor: '#E6ECDD' },
  imagePlaceholder: { width: 88, height: 78, borderRadius: 11, backgroundColor: colors.leafPale, alignItems: 'center', justifyContent: 'center' },
  imagePlaceholderText: { color: colors.leaf, fontSize: 7, fontWeight: '900', letterSpacing: 1, marginTop: 3 },
  imagePickerCopy: { flex: 1, minWidth: 0 },
  imagePickerTitle: { color: colors.ink, fontSize: 11, fontWeight: '900' },
  imagePickerHint: { color: colors.muted, fontSize: 9, lineHeight: 13, marginTop: 4 },
  pickImageButton: { alignSelf: 'flex-start', minHeight: 32, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.forest, borderRadius: 10, paddingHorizontal: 10, marginTop: 8 },
  pickImageButtonDisabled: { backgroundColor: '#E7EAE3' },
  pickImageButtonText: { color: colors.paper, fontSize: 9, fontWeight: '800' },
  pickImageButtonTextDisabled: { color: colors.muted },
  removeImageButton: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.dangerPale },
  imageUploadNote: { color: colors.muted, fontSize: 9, lineHeight: 13, marginTop: 6, paddingHorizontal: 2 },
  formField: { marginBottom: 13, flex: 1 },
  formRow: { flexDirection: 'row', gap: 10 },
  formHalf: { flex: 1 },
  multilineInput: { minHeight: 76, paddingTop: 10, lineHeight: 18 },
  featuredRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.paper, borderRadius: 13, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12, paddingVertical: 10, marginTop: 2 },
  featuredCopy: { flex: 1, paddingRight: 10 },
  featuredTitle: { color: colors.text, fontSize: 11, fontWeight: '800' },
  featuredHint: { color: colors.muted, fontSize: 9, marginTop: 3 },
  formErrorBox: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: colors.dangerPale, borderRadius: 11, padding: 10, marginTop: 13 },
  formError: { color: colors.danger, fontSize: 10, lineHeight: 14, flex: 1 },
  saveButton: { marginTop: 15 },
  formFootnote: { color: colors.muted, fontSize: 9, lineHeight: 14, textAlign: 'center', marginTop: 10 },
});
