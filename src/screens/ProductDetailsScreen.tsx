import React from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { AppButton } from '../components/AppButton';
import { ProductArtwork } from '../components/ProductArtwork';
import { useShop } from '../context/ShopContext';
import { colors, formatLkr, radius } from '../theme';
import { RootStackParamList } from '../navigation/types';

export default function ProductDetailsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ProductDetails'>>();
  const { products, addToCart } = useShop();
  const { width } = useWindowDimensions();
  const desktopWeb = Platform.OS === 'web' && width >= 960;
  const product = products.find((item) => item.id === route.params.productId);

  if (!product) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.missing}>
          <Text style={styles.title}>Product not found</Text>
          <AppButton title="Back to the shop" onPress={() => navigation.goBack()} style={{ marginTop: 18 }} />
        </View>
      </SafeAreaView>
    );
  }

  const handleAdd = async () => {
    try {
      await addToCart(product);
      Alert.alert('Added to your bag', `${product.name} is in your shopping bag.`, [
        { text: 'Keep browsing', style: 'cancel' },
        { text: 'View bag', onPress: () => navigation.navigate('Tabs', { screen: 'Cart' }) },
      ]);
    } catch (error) {
      Alert.alert('Could not add item', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, desktopWeb && styles.contentDesktop]}>
        <View style={styles.topRow}>
          <TouchableOpacity accessibilityLabel="Go back" onPress={() => navigation.goBack()} style={styles.backButton}><Ionicons name="arrow-back" size={20} color={colors.ink} /></TouchableOpacity>
          <Text style={styles.topTitle}>TEA DETAILS</Text>
          <TouchableOpacity accessibilityLabel="Open shopping bag" onPress={() => navigation.navigate('Tabs', { screen: 'Cart' })} style={styles.backButton}><Ionicons name="bag-handle-outline" size={20} color={colors.ink} /></TouchableOpacity>
        </View>
        <View style={[styles.productPanel, desktopWeb && styles.productPanelDesktop]}>
          <View style={[styles.artworkWrap, desktopWeb && styles.artworkWrapDesktop]}><ProductArtwork product={product} height={desktopWeb ? 460 : 280} /></View>
          <View style={[styles.detailBody, desktopWeb && styles.detailBodyDesktop]}>
          <View style={styles.metaRow}><Text style={styles.category}>{product.category.toUpperCase()}</Text><View style={styles.stockPill}><View style={[styles.stockDot, product.stock > 0 ? styles.inStockDot : styles.outStockDot]} /><Text style={[styles.stockText, product.stock > 0 ? styles.inStockText : styles.outStockText]}>{product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</Text></View></View>
          <Text style={styles.name}>{product.name}</Text>
          <Text style={styles.origin}><Ionicons name="location-outline" size={14} color={colors.leaf} />  {product.origin}, Sri Lanka</Text>
          <Text style={styles.price}>{formatLkr(product.priceLkr)} <Text style={styles.perPack}>/ 100 g pack</Text></Text>
          <View style={styles.divider} />
          <Text style={styles.sectionLabel}>ABOUT THIS TEA</Text>
          <Text style={styles.description}>{product.description}</Text>
          <View style={styles.brewCard}>
            <View style={styles.brewIcon}><Ionicons name="cafe-outline" size={20} color={colors.forest} /></View>
            <View style={styles.brewCopy}><Text style={styles.brewTitle}>A good way to brew</Text><Text style={styles.brewText}>{product.brewGuide}</Text></View>
          </View>
          <View style={styles.originNote}><Ionicons name="leaf-outline" size={16} color={colors.forest} /><Text style={styles.originNoteText}>Carefully selected from Sri Lankan tea-growing regions.</Text></View>
          </View>
        </View>
      </ScrollView>
      <View style={[styles.bottomBar, desktopWeb && styles.bottomBarDesktop]}>
        <View><Text style={styles.bottomLabel}>YOUR CUP STARTS AT</Text><Text style={styles.bottomPrice}>{formatLkr(product.priceLkr)}</Text></View>
        <AppButton title={product.stock > 0 ? 'Add to bag' : 'Sold out'} disabled={product.stock < 1} onPress={() => { void handleAdd(); }} style={styles.addButton} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  content: { width: '100%', paddingHorizontal: 18, paddingBottom: 24 },
  contentDesktop: { maxWidth: 1240, alignSelf: 'center', paddingHorizontal: 42, paddingBottom: 34 },
  topRow: { height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backButton: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  topTitle: { color: colors.muted, fontSize: 9, fontWeight: '800', letterSpacing: 1.5 },
  productPanel: { width: '100%' },
  productPanelDesktop: { flexDirection: 'row', alignItems: 'center', gap: 38, paddingTop: 12 },
  artworkWrap: { width: '100%' },
  artworkWrapDesktop: { flex: 1, width: 'auto' },
  detailBody: { paddingTop: 20 },
  detailBodyDesktop: { flex: 1, paddingTop: 0, paddingHorizontal: 8 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  category: { color: colors.leaf, fontSize: 10, fontWeight: '900', letterSpacing: 1.2 },
  stockPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.successPale, borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 5 },
  stockDot: { width: 6, height: 6, borderRadius: 3 },
  inStockDot: { backgroundColor: colors.success },
  outStockDot: { backgroundColor: colors.danger },
  stockText: { fontSize: 10, fontWeight: '700' },
  inStockText: { color: colors.success },
  outStockText: { color: colors.danger },
  name: { color: colors.ink, fontSize: 29, lineHeight: 34, fontWeight: '800', letterSpacing: -0.8, marginTop: 9 },
  origin: { color: colors.muted, fontSize: 12, marginTop: 8 },
  price: { color: colors.forest, fontSize: 19, fontWeight: '900', marginTop: 17 },
  perPack: { color: colors.muted, fontSize: 11, fontWeight: '500' },
  divider: { height: 1, backgroundColor: colors.line, marginVertical: 20 },
  sectionLabel: { color: colors.muted, fontSize: 9, letterSpacing: 1.3, fontWeight: '900' },
  description: { color: colors.text, fontSize: 14, lineHeight: 21, marginTop: 9 },
  brewCard: { flexDirection: 'row', gap: 12, backgroundColor: '#E9EFE6', padding: 14, borderRadius: radius.md, marginTop: 22 },
  brewIcon: { width: 37, height: 37, borderRadius: 13, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  brewCopy: { flex: 1 },
  brewTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  brewText: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 5 },
  originNote: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 17 },
  originNoteText: { color: colors.muted, fontSize: 11, flex: 1 },
  bottomBar: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 14, backgroundColor: colors.paper, borderTopWidth: 1, borderTopColor: colors.line },
  bottomBarDesktop: { maxWidth: 1240, alignSelf: 'center', paddingHorizontal: 42, borderTopWidth: 0, backgroundColor: colors.cream },
  bottomLabel: { color: colors.muted, fontSize: 8, fontWeight: '800', letterSpacing: 0.8 },
  bottomPrice: { color: colors.ink, fontSize: 16, fontWeight: '900', marginTop: 3 },
  addButton: { minWidth: 150 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { color: colors.ink, fontSize: 24, fontWeight: '800' },
});
