import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NavigationProp } from '@react-navigation/native';
import { useShop } from '../context/ShopContext';
import { colors, radius } from '../theme';
import { RootStackParamList, TabParamList } from '../navigation/types';

type AppNav = NavigationProp<RootStackParamList & TabParamList>;

function MenuRow({
  icon, title, detail, onPress, last = false, accent = false,
}: {
  icon: keyof typeof Ionicons.glyphMap; title: string; detail: string; onPress: () => void; last?: boolean; accent?: boolean;
}) {
  return (
    <TouchableOpacity accessibilityRole="button" activeOpacity={0.78} onPress={onPress} style={[styles.menuRow, last && styles.lastMenuRow]}>
      <View style={[styles.menuIcon, accent && styles.menuIconAccent]}><Ionicons name={icon} size={18} color={accent ? colors.gold : colors.forest} /></View>
      <View style={styles.menuCopy}><Text style={styles.menuTitle}>{title}</Text><Text style={styles.menuDetail}>{detail}</Text></View>
      <Ionicons name="chevron-forward" size={17} color="#9BA59D" />
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const navigation = useNavigation<AppNav>();
  const { cartCount, orders, products, user, authLoading, signOutCustomer } = useShop();
  const accountName = typeof user?.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : 'Welcome to Ceylon Leaf';
  const accountCaption = user?.email ?? (authLoading ? 'Checking your account…' : 'A slower kind of tea, from Sri Lanka.');
  const signOut = async () => {
    try { await signOutCustomer(); }
    catch (error) { Alert.alert('Could not sign out', error instanceof Error ? error.message : 'Please try again.'); }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View><Text style={styles.eyebrow}>A LITTLE SPACE FOR YOU</Text><Text style={styles.title}>Your account</Text></View>
          <View style={styles.headerMark}><Ionicons name="person-outline" size={19} color={colors.forest} /></View>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.avatar}><Ionicons name="leaf" size={26} color={colors.paper} /></View>
          <View style={styles.profileCopy}><Text numberOfLines={1} style={styles.profileName}>{accountName}</Text><Text numberOfLines={1} style={styles.profileSub}>{accountCaption}</Text></View>
          <View style={styles.guestBadge}><Text style={styles.guestBadgeText}>{user ? 'MEMBER' : authLoading ? '…' : 'GUEST'}</Text></View>
          <View style={styles.cardRing} />
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}><Text style={styles.statNumber}>{orders.length}</Text><Text style={styles.statLabel}>ORDERS</Text></View>
          <View style={styles.statCard}><Text style={styles.statNumber}>{cartCount}</Text><Text style={styles.statLabel}>IN YOUR BAG</Text></View>
          <View style={styles.statCard}><Text style={styles.statNumber}>{products.length}</Text><Text style={styles.statLabel}>TEA BLENDS</Text></View>
        </View>

        <View style={styles.accountActionCard}>
          <View style={[styles.accountActionIcon, user && styles.accountActionIconMember]}><Ionicons name={user ? 'shield-checkmark-outline' : 'person-add-outline'} size={18} color={colors.forest} /></View>
          <View style={styles.accountActionCopy}><Text style={styles.accountActionTitle}>{user ? 'Account connected' : 'Make your tea ritual yours'}</Text><Text style={styles.accountActionDetail}>{user ? 'Your orders are linked to this account.' : 'Create an account to keep your order history.'}</Text></View>
          {user ? <TouchableOpacity accessibilityRole="button" onPress={() => { void signOut(); }} style={styles.accountActionButton}><Text style={styles.accountActionButtonText}>Sign out</Text></TouchableOpacity> : <TouchableOpacity accessibilityRole="button" onPress={() => navigation.navigate('Auth')} style={styles.accountActionButton}><Text style={styles.accountActionButtonText}>Join</Text></TouchableOpacity>}
        </View>

        <View style={styles.sectionHead}><View><Text style={styles.sectionTitle}>Your shopping</Text><Text style={styles.sectionSub}>Quick access to your bag and orders.</Text></View></View>
        <View style={styles.menuCard}>
          <MenuRow icon="receipt-outline" title="Order history" detail="See recent orders and totals" onPress={() => navigation.navigate('Orders')} />
          <MenuRow icon="bag-handle-outline" title="Shopping bag" detail={`${cartCount} ${cartCount === 1 ? 'item' : 'items'} ready for checkout`} onPress={() => navigation.navigate('Cart')} last />
        </View>

        <View style={styles.sectionHead}><View><Text style={styles.sectionTitle}>Store management</Text><Text style={styles.sectionSub}>Authorized staff access.</Text></View><View style={styles.staffLock}><Ionicons name="lock-closed-outline" size={13} color={colors.muted} /></View></View>
        <View style={styles.menuCard}>
          <MenuRow icon="storefront-outline" title="Manage the collection" detail="Staff sign-in required for inventory updates" onPress={() => navigation.navigate('Admin')} last accent />
        </View>

        <View style={styles.aboutCard}>
          <View style={styles.aboutTop}><View style={styles.aboutMark}><Ionicons name="leaf-outline" size={21} color={colors.forest} /></View><View style={styles.aboutTopCopy}><Text style={styles.aboutEyebrow}>CEYLON LEAF</Text><Text style={styles.aboutTitle}>Rooted in the island.</Text></View><Ionicons name="sparkles-outline" size={18} color={colors.gold} /></View>
          <Text style={styles.aboutText}>A thoughtful selection of Ceylon teas, inspired by the people and landscapes behind every leaf.</Text>
          <View style={styles.aboutDivider} />
          <View style={styles.promiseRow}><Ionicons name="cube-outline" size={14} color={colors.leaf} /><Text style={styles.promiseText}>Free delivery on orders over LKR 5,000</Text></View>
        </View>
        <Text style={styles.footer}>CEYLON LEAF · MADE FOR A MOMENT OF CALM</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  content: { width: '100%', maxWidth: 1000, alignSelf: 'center', paddingHorizontal: 19, paddingTop: 17, paddingBottom: 36 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 17 },
  eyebrow: { color: colors.leaf, fontSize: 9, fontWeight: '900', letterSpacing: 1.2, marginBottom: 6 },
  title: { color: colors.ink, fontSize: 28, fontWeight: '800', letterSpacing: -0.7 },
  headerMark: { width: 43, height: 43, borderRadius: 15, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  profileCard: { minHeight: 104, backgroundColor: colors.forest, borderRadius: 23, padding: 16, flexDirection: 'row', alignItems: 'center', overflow: 'hidden', position: 'relative' },
  avatar: { width: 52, height: 52, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  profileCopy: { marginLeft: 12, flex: 1, zIndex: 1 },
  profileName: { color: colors.paper, fontSize: 14, fontWeight: '800' },
  profileSub: { color: '#D3DFD5', fontSize: 10, marginTop: 4 },
  guestBadge: { borderRadius: radius.pill, borderWidth: 1, borderColor: 'rgba(255,255,255,0.24)', paddingHorizontal: 8, paddingVertical: 5, zIndex: 1 },
  guestBadgeText: { color: '#E0E8DF', fontSize: 7, fontWeight: '900', letterSpacing: 0.8 },
  cardRing: { position: 'absolute', width: 130, height: 130, borderRadius: 65, borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)', right: -52, top: -57 },
  statsRow: { flexDirection: 'row', gap: 9, marginTop: 12 },
  statCard: { flex: 1, backgroundColor: colors.paper, borderRadius: 16, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', minHeight: 68 },
  statNumber: { color: colors.ink, fontSize: 17, fontWeight: '900' },
  statLabel: { color: colors.muted, fontSize: 7, letterSpacing: 0.65, fontWeight: '900', marginTop: 4 },
  accountActionCard: { minHeight: 66, backgroundColor: colors.paper, borderRadius: 17, borderWidth: 1, borderColor: colors.line, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 11 },
  accountActionIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.leafPale, alignItems: 'center', justifyContent: 'center' },
  accountActionIconMember: { backgroundColor: colors.successPale },
  accountActionCopy: { flex: 1 },
  accountActionTitle: { color: colors.ink, fontSize: 11, fontWeight: '900' },
  accountActionDetail: { color: colors.muted, fontSize: 9, lineHeight: 13, marginTop: 3 },
  accountActionButton: { borderRadius: radius.pill, backgroundColor: colors.forest, paddingHorizontal: 12, paddingVertical: 8 },
  accountActionButtonText: { color: colors.paper, fontSize: 9, fontWeight: '900' },
  sectionHead: { marginTop: 23, marginBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { color: colors.ink, fontSize: 16, fontWeight: '800' },
  sectionSub: { color: colors.muted, fontSize: 10, marginTop: 3 },
  staffLock: { width: 28, height: 28, borderRadius: 10, backgroundColor: '#ECEDE5', alignItems: 'center', justifyContent: 'center' },
  menuCard: { backgroundColor: colors.paper, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12 },
  menuRow: { minHeight: 68, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.line },
  lastMenuRow: { borderBottomWidth: 0 },
  menuIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.leafPale, alignItems: 'center', justifyContent: 'center' },
  menuIconAccent: { backgroundColor: colors.goldPale },
  menuCopy: { flex: 1, marginLeft: 10 },
  menuTitle: { color: colors.text, fontSize: 12, fontWeight: '800' },
  menuDetail: { color: colors.muted, fontSize: 10, marginTop: 3 },
  aboutCard: { backgroundColor: '#ECEFE7', borderRadius: radius.lg, padding: 16, marginTop: 21, borderWidth: 1, borderColor: '#E3E7DD' },
  aboutTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  aboutMark: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  aboutTopCopy: { flex: 1 },
  aboutEyebrow: { color: colors.leaf, fontSize: 8, fontWeight: '900', letterSpacing: 1 },
  aboutTitle: { color: colors.ink, fontSize: 14, fontWeight: '900', marginTop: 3 },
  aboutText: { color: colors.muted, fontSize: 10, lineHeight: 16, marginTop: 11 },
  aboutDivider: { height: 1, backgroundColor: '#D9DED4', marginVertical: 12 },
  promiseRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  promiseText: { color: colors.forest, fontSize: 9, fontWeight: '800' },
  footer: { color: '#9CA59D', fontSize: 8, textAlign: 'center', fontWeight: '800', letterSpacing: 1, marginTop: 17 },
});
