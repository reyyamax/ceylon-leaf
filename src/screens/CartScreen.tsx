import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NavigationProp } from '@react-navigation/native';
import { AppButton } from '../components/AppButton';
import { ProductArtwork } from '../components/ProductArtwork';
import { useShop } from '../context/ShopContext';
import { colors, formatLkr, radius } from '../theme';
import { RootStackParamList, TabParamList } from '../navigation/types';

type AppNav = NavigationProp<RootStackParamList & TabParamList>;

export default function CartScreen() {
  const navigation = useNavigation<AppNav>();
  const { cart, setCartQuantity, removeFromCart, subtotalLkr, deliveryLkr, totalLkr } = useShop();

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.headingRow}><View><Text style={styles.eyebrow}>YOUR NEXT GOOD CUP</Text><Text style={styles.title}>Shopping bag</Text></View><View style={styles.countPill}><Ionicons name="bag-handle-outline" size={14} color={colors.forest} /><Text style={styles.countText}>{cart.reduce((sum, line) => sum + line.quantity, 0)} items</Text></View></View>

        {cart.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}><Ionicons name="bag-handle-outline" size={30} color={colors.forest} /></View>
            <Text style={styles.emptyTitle}>Your bag is taking a breather.</Text>
            <Text style={styles.emptyBody}>Explore the collection and find something lovely to steep.</Text>
            <AppButton title="Browse the teas" onPress={() => navigation.navigate('Shop')} style={styles.emptyButton} />
          </View>
        ) : (
          <>
            <View style={styles.itemList}>
              {cart.map(({ product, quantity }) => (
                <View key={product.id} style={styles.itemCard}>
                  <View style={styles.imageWrap}><ProductArtwork product={product} height={103} /></View>
                  <View style={styles.itemInfo}>
                    <Text style={styles.category}>{product.category.toUpperCase()}</Text>
                    <Text numberOfLines={2} style={styles.itemName}>{product.name}</Text>
                    <Text style={styles.itemOrigin}>{product.origin}, Sri Lanka</Text>
                    <Text style={styles.itemPrice}>{formatLkr(product.priceLkr)}</Text>
                    <View style={styles.controlsRow}>
                      <View style={styles.quantityControl}>
                        <TouchableOpacity accessibilityLabel={`Decrease ${product.name} quantity`} style={styles.quantityButton} onPress={() => { void setCartQuantity(product.id, quantity - 1); }}><Ionicons name="remove" size={16} color={colors.ink} /></TouchableOpacity>
                        <Text style={styles.quantityText}>{quantity}</Text>
                        <TouchableOpacity accessibilityLabel={`Increase ${product.name} quantity`} style={styles.quantityButton} onPress={() => { void setCartQuantity(product.id, quantity + 1); }}><Ionicons name="add" size={16} color={colors.ink} /></TouchableOpacity>
                      </View>
                      <TouchableOpacity accessibilityLabel={`Remove ${product.name}`} onPress={() => { void removeFromCart(product.id); }} style={styles.removeButton}><Ionicons name="trash-outline" size={16} color={colors.muted} /><Text style={styles.removeText}>Remove</Text></TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))}
            </View>

            <View style={styles.shippingNote}><View style={styles.shippingIcon}><Ionicons name="gift-outline" size={16} color={colors.forest} /></View><Text style={styles.shippingText}>{subtotalLkr >= 5000 ? 'Lovely — your order qualifies for free delivery.' : `Spend ${formatLkr(Math.max(0, 5000 - subtotalLkr))} more for free delivery.`}</Text></View>

            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>Order summary</Text>
              <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Subtotal</Text><Text style={styles.summaryValue}>{formatLkr(subtotalLkr)}</Text></View>
              <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Delivery</Text><Text style={[styles.summaryValue, deliveryLkr === 0 && styles.freeText]}>{deliveryLkr === 0 ? 'Free' : formatLkr(deliveryLkr)}</Text></View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryRow}><Text style={styles.totalLabel}>Total</Text><Text style={styles.totalValue}>{formatLkr(totalLkr)}</Text></View>
              <Text style={styles.paymentNote}><Ionicons name="shield-checkmark-outline" size={13} color={colors.leaf} />  Cash on delivery · No card required</Text>
            </View>
            <AppButton title="Continue to checkout" onPress={() => navigation.navigate('Checkout')} style={styles.checkoutButton} />
            <TouchableOpacity onPress={() => navigation.navigate('Shop')} style={styles.continueShopping}><Text style={styles.continueShoppingText}>Continue shopping</Text></TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  content: { width: '100%', maxWidth: 1100, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 16, paddingBottom: 30 },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  eyebrow: { color: colors.leaf, fontSize: 9, fontWeight: '800', letterSpacing: 1.2, marginBottom: 6 },
  title: { color: colors.ink, fontSize: 28, fontWeight: '800', letterSpacing: -0.7 },
  countPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.leafPale, paddingHorizontal: 10, paddingVertical: 8, borderRadius: radius.pill },
  countText: { color: colors.forest, fontSize: 10, fontWeight: '800' },
  emptyState: { alignItems: 'center', backgroundColor: colors.paper, borderRadius: 24, borderWidth: 1, borderColor: colors.line, padding: 27, marginTop: 25 },
  emptyIcon: { width: 68, height: 68, borderRadius: 23, backgroundColor: colors.leafPale, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { color: colors.ink, fontSize: 18, fontWeight: '800', marginTop: 17, textAlign: 'center' },
  emptyBody: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 7, maxWidth: 240 },
  emptyButton: { marginTop: 20, paddingHorizontal: 22 },
  itemList: { gap: 12 },
  itemCard: { padding: 10, borderRadius: radius.lg, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, flexDirection: 'row', gap: 12 },
  imageWrap: { width: 82, overflow: 'hidden', borderRadius: 13 },
  itemInfo: { flex: 1, paddingVertical: 2 },
  category: { color: colors.leaf, fontSize: 8, letterSpacing: 1, fontWeight: '900' },
  itemName: { color: colors.ink, fontSize: 14, lineHeight: 18, fontWeight: '800', marginTop: 4 },
  itemOrigin: { color: colors.muted, fontSize: 10, marginTop: 3 },
  itemPrice: { color: colors.forest, fontSize: 13, fontWeight: '900', marginTop: 6 },
  controlsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  quantityControl: { height: 30, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cream, borderRadius: 10, borderWidth: 1, borderColor: colors.line },
  quantityButton: { width: 30, height: 28, alignItems: 'center', justifyContent: 'center' },
  quantityText: { color: colors.ink, fontSize: 12, minWidth: 20, textAlign: 'center', fontWeight: '800' },
  removeButton: { flexDirection: 'row', gap: 4, alignItems: 'center', padding: 4 },
  removeText: { color: colors.muted, fontSize: 10, fontWeight: '700' },
  shippingNote: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 17, padding: 12, backgroundColor: '#EBF0E7', borderRadius: radius.md },
  shippingIcon: { width: 30, height: 30, borderRadius: 10, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  shippingText: { flex: 1, color: colors.forest, fontSize: 11, lineHeight: 15, fontWeight: '700' },
  summaryCard: { backgroundColor: colors.paper, padding: 17, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, marginTop: 18 },
  summaryTitle: { color: colors.ink, fontSize: 15, fontWeight: '800', marginBottom: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  summaryLabel: { color: colors.muted, fontSize: 12 },
  summaryValue: { color: colors.text, fontSize: 12, fontWeight: '700' },
  freeText: { color: colors.success },
  summaryDivider: { height: 1, backgroundColor: colors.line, marginVertical: 8 },
  totalLabel: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  totalValue: { color: colors.forest, fontSize: 16, fontWeight: '900' },
  paymentNote: { color: colors.muted, fontSize: 10, marginTop: 12 },
  checkoutButton: { marginTop: 15 },
  continueShopping: { alignItems: 'center', paddingVertical: 13 },
  continueShoppingText: { color: colors.forest, fontSize: 12, fontWeight: '800' },
});
