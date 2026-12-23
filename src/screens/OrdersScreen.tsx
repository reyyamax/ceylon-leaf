import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NavigationProp } from '@react-navigation/native';
import { AppButton } from '../components/AppButton';
import { useShop } from '../context/ShopContext';
import { colors, formatLkr, radius } from '../theme';
import { RootStackParamList, TabParamList } from '../navigation/types';

type AppNav = NavigationProp<RootStackParamList & TabParamList>;

export default function OrdersScreen() {
  const navigation = useNavigation<AppNav>();
  const { orders } = useShop();
  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.headingRow}><View><Text style={styles.eyebrow}>A LITTLE TEA, ON ITS WAY</Text><Text style={styles.title}>Your orders</Text></View><View style={styles.iconCircle}><Ionicons name="receipt-outline" size={21} color={colors.forest} /></View></View>
        <Text style={styles.intro}>Keep track of your Ceylon Leaf orders.</Text>
        {orders.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}><Ionicons name="file-tray-outline" size={28} color={colors.forest} /></View>
            <Text style={styles.emptyTitle}>Nothing steeping yet.</Text>
            <Text style={styles.emptyBody}>Place your first order and its details will appear here.</Text>
            <AppButton title="Explore the collection" onPress={() => navigation.navigate('Shop')} style={styles.emptyButton} />
          </View>
        ) : (
          <View style={styles.orderList}>
            {orders.map((order) => {
              const date = new Date(order.createdAt).toLocaleDateString('en-LK', { day: '2-digit', month: 'short', year: 'numeric' });
              const quantity = order.items.reduce((sum, line) => sum + line.quantity, 0);
              return (
                <View key={order.id} style={styles.orderCard}>
                  <View style={styles.orderTop}>
                    <View><Text style={styles.referenceLabel}>ORDER REFERENCE</Text><Text selectable style={styles.reference}>{order.id.length > 18 ? order.id.slice(0, 8).toUpperCase() : order.id}</Text></View>
                    <View style={styles.statusPill}><View style={styles.statusDot} /><Text style={styles.statusText}>{order.status}</Text></View>
                  </View>
                  <View style={styles.orderDivider} />
                  <View style={styles.orderMeta}><View style={styles.metaItem}><Ionicons name="calendar-outline" size={14} color={colors.muted} /><Text style={styles.metaText}>{date}</Text></View><View style={styles.metaItem}><Ionicons name="bag-outline" size={14} color={colors.muted} /><Text style={styles.metaText}>{quantity} {quantity === 1 ? 'item' : 'items'}</Text></View></View>
                  <View style={styles.itemNames}>{order.items.map((line) => <Text key={line.product.id} numberOfLines={1} style={styles.itemName}>•  {line.product.name} × {line.quantity}</Text>)}</View>
                  <View style={styles.orderBottom}><Text style={styles.totalLabel}>Total · cash on delivery</Text><Text style={styles.totalValue}>{formatLkr(order.totalLkr)}</Text></View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  content: { width: '100%', maxWidth: 1000, alignSelf: 'center', paddingHorizontal: 19, paddingTop: 17, paddingBottom: 32 },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eyebrow: { color: colors.leaf, fontSize: 9, fontWeight: '900', letterSpacing: 1.2, marginBottom: 6 },
  title: { color: colors.ink, fontSize: 28, fontWeight: '800', letterSpacing: -0.7 },
  iconCircle: { width: 46, height: 46, borderRadius: 16, backgroundColor: colors.leafPale, alignItems: 'center', justifyContent: 'center' },
  intro: { color: colors.muted, fontSize: 12, marginTop: 7, marginBottom: 19 },
  emptyCard: { alignItems: 'center', backgroundColor: colors.paper, borderRadius: 23, borderWidth: 1, borderColor: colors.line, padding: 24, marginTop: 11 },
  emptyIcon: { width: 65, height: 65, borderRadius: 22, backgroundColor: colors.leafPale, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { color: colors.ink, fontSize: 17, fontWeight: '800', marginTop: 16 },
  emptyBody: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 6, maxWidth: 230 },
  emptyButton: { marginTop: 18, paddingHorizontal: 20 },
  orderList: { gap: 12 },
  orderCard: { backgroundColor: colors.paper, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 15 },
  orderTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  referenceLabel: { color: colors.muted, fontSize: 8, fontWeight: '900', letterSpacing: 1 },
  reference: { color: colors.ink, fontSize: 15, fontWeight: '900', marginTop: 4 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.successPale, paddingHorizontal: 9, paddingVertical: 6, borderRadius: radius.pill },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.success },
  statusText: { color: colors.success, fontSize: 9, fontWeight: '800' },
  orderDivider: { height: 1, backgroundColor: colors.line, marginVertical: 12 },
  orderMeta: { flexDirection: 'row', alignItems: 'center', gap: 17 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { color: colors.muted, fontSize: 10 },
  itemNames: { marginTop: 11, gap: 4 },
  itemName: { color: colors.text, fontSize: 11, lineHeight: 16 },
  orderBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.line, marginTop: 13, paddingTop: 12 },
  totalLabel: { color: colors.muted, fontSize: 10 },
  totalValue: { color: colors.forest, fontSize: 14, fontWeight: '900' },
});
