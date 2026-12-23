import React from 'react';
import { Image, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NavigationProp } from '@react-navigation/native';
import { AppButton } from '../components/AppButton';
import { ProductCard } from '../components/ProductCard';
import { SectionHeading } from '../components/SectionHeading';
import { useShop } from '../context/ShopContext';
import { colors, radius } from '../theme';
import { Product } from '../types';
import { RootStackParamList, TabParamList } from '../navigation/types';

type AppNav = NavigationProp<RootStackParamList & TabParamList>;
const moods = [
  { label: 'Bright & brisk', icon: 'sunny-outline' as const },
  { label: 'Soft & calming', icon: 'leaf-outline' as const },
  { label: 'Warm & spiced', icon: 'flame-outline' as const },
];

export default function HomeScreen() {
  const navigation = useNavigation<AppNav>();
  const { products, addToCart, cartCount } = useShop();
  const { width } = useWindowDimensions();
  const desktopWeb = Platform.OS === 'web' && width >= 960;
  const featured = products.filter((product) => product.featured).slice(0, 4);
  const heroImage = featured[0]?.imageUrl || products[0]?.imageUrl || 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=900&q=85';
  const openProduct = (product: Product) => navigation.navigate('ProductDetails', { productId: product.id });

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, desktopWeb && styles.contentDesktop]}>
        {!desktopWeb ? (
          <View style={styles.topbar}>
            <View style={styles.brandRow}>
              <View style={styles.brandMark}><Ionicons name="leaf" size={19} color={colors.paper} /></View>
              <View><Text style={styles.brandName}>ceylon leaf</Text><Text style={styles.brandCaption}>A slower kind of tea</Text></View>
            </View>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open shopping bag" style={styles.bagButton} onPress={() => navigation.navigate('Cart')}>
              <Ionicons name="bag-handle-outline" size={22} color={colors.ink} />
              {cartCount > 0 ? <View style={styles.badge}><Text style={styles.badgeText}>{cartCount > 9 ? '9+' : cartCount}</Text></View> : null}
            </TouchableOpacity>
          </View>
        ) : null}

        <View style={styles.welcomeRow}>
          <View>
            <Text style={styles.eyebrow}>FROM OUR ISLAND, WITH CARE</Text>
            <Text style={styles.title}>Make room for{ '\n' }a slower cup.</Text>
          </View>
          <View style={styles.sunSeal}><Ionicons name="sunny-outline" size={24} color={colors.gold} /><Text style={styles.sealText}>100%{ '\n' }CEYLON</Text></View>
        </View>

        <View style={[styles.hero, desktopWeb && styles.heroDesktop]}>
          <Image source={{ uri: heroImage }} resizeMode="cover" style={styles.heroImage} />
          <View style={styles.heroScrim} />
          <View style={styles.heroCopy}>
            <View style={styles.heroTag}><View style={styles.heroDot} /><Text style={styles.heroTagText}>SMALL-BATCH HARVEST</Text></View>
            <Text style={styles.heroTitle}>Good leaves.{ '\n' }Good moments.</Text>
            <Text style={styles.heroBody}>Thoughtfully selected teas from the misty hills of Sri Lanka.</Text>
            <AppButton title="Explore the collection" variant="ghost" onPress={() => navigation.navigate('Shop')} style={styles.heroButton} />
          </View>
          <View style={styles.heroIllustration}>
            <View style={styles.heroCircle}><Ionicons name="leaf-outline" size={61} color="#E5EFD9" /></View>
            <View style={styles.heroCup}><View style={styles.cupTea} /><View style={styles.cupHandle} /></View>
            <Text style={styles.heroOrigin}>SRI LANKA · 06° N</Text>
          </View>
          <View style={styles.heroDecorOne} /><View style={styles.heroDecorTwo} />
        </View>

        <View style={styles.section}>
          <SectionHeading title="Find your kind of cup" subtitle="A little mood goes a long way." />
          <View style={[styles.moodList, desktopWeb && styles.moodListDesktop]}>
            {moods.map((mood) => (
              <TouchableOpacity key={mood.label} style={[styles.moodCard, desktopWeb && styles.moodCardDesktop]} activeOpacity={0.82} onPress={() => navigation.navigate('Shop')}>
                <View style={styles.moodIcon}><Ionicons name={mood.icon} size={19} color={colors.forest} /></View>
                <Text style={styles.moodText}>{mood.label}</Text>
                <Ionicons name="arrow-forward" size={15} color={colors.muted} />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeading title="The favourites" subtitle="Small-batch picks to start with." action="View all" onAction={() => navigation.navigate('Shop')} />
          {featured.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.productRail}>
              {featured.map((product) => <ProductCard key={product.id} product={product} onPress={() => openProduct(product)} onAdd={addToCart} />)}
            </ScrollView>
          ) : (
            <TouchableOpacity style={styles.emptyFeature} onPress={() => navigation.navigate('Shop')}>
              <Text style={styles.emptyFeatureText}>New harvests are being prepared.</Text>
              <Text style={styles.emptyFeatureLink}>Browse the shop →</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.promiseCard}>
          <View style={styles.promiseIcon}><Ionicons name="leaf-outline" size={20} color={colors.forest} /></View>
          <View style={styles.promiseCopy}><Text style={styles.promiseTitle}>Rooted in Sri Lanka</Text><Text style={styles.promiseBody}>A considered collection inspired by the growers and regions that make Ceylon tea special.</Text></View>
        </View>
        <Text style={styles.footerNote}>CEYLON LEAF · MADE FOR A MOMENT OF CALM</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  content: { width: '100%', paddingHorizontal: 20, paddingBottom: 28 },
  contentDesktop: { maxWidth: 1320, alignSelf: 'center', paddingHorizontal: 42, paddingBottom: 44 },
  topbar: { height: 62, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center' },
  brandName: { color: colors.ink, fontSize: 16, fontWeight: '900', letterSpacing: -0.4 },
  brandCaption: { color: colors.muted, fontSize: 10, marginTop: 1 },
  bagButton: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', right: -4, top: -4, minWidth: 17, height: 17, borderRadius: 9, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: colors.paper, fontSize: 9, fontWeight: '800' },
  welcomeRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 22, marginBottom: 18 },
  eyebrow: { color: colors.leaf, fontSize: 9, letterSpacing: 1.4, fontWeight: '800', marginBottom: 9 },
  title: { color: colors.ink, fontSize: 30, lineHeight: 34, letterSpacing: -1, fontWeight: '800' },
  sunSeal: { width: 62, height: 62, borderRadius: 31, borderWidth: 1, borderColor: '#DBD4C6', alignItems: 'center', justifyContent: 'center', marginBottom: 3 },
  sealText: { color: colors.muted, fontSize: 7, lineHeight: 9, textAlign: 'center', fontWeight: '800', letterSpacing: 0.7, marginTop: 1 },
  hero: { minHeight: 248, borderRadius: 26, backgroundColor: colors.forestDeep, flexDirection: 'row', overflow: 'hidden', position: 'relative', padding: 20 },
  heroDesktop: { minHeight: 330, padding: 42, borderRadius: 30 },
  heroImage: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, opacity: 0.28 },
  heroScrim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(15,45,33,0.70)' },
  heroCopy: { flex: 1.15, zIndex: 2, justifyContent: 'center' },
  heroTag: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 20 },
  heroDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#D7B878' },
  heroTagText: { color: '#E7EBDD', fontSize: 8, letterSpacing: 0.7, fontWeight: '800' },
  heroTitle: { color: colors.paper, fontSize: 27, lineHeight: 30, fontWeight: '800', letterSpacing: -0.8, marginTop: 16 },
  heroBody: { color: '#E1E8DF', fontSize: 12, lineHeight: 17, marginTop: 9, maxWidth: 205 },
  heroButton: { alignSelf: 'flex-start', marginTop: 16, minHeight: 40, paddingHorizontal: 13, backgroundColor: '#F0EBDD' },
  heroIllustration: { flex: 0.72, justifyContent: 'center', alignItems: 'center', zIndex: 1 },
  heroCircle: { width: 115, height: 115, borderRadius: 58, backgroundColor: 'rgba(229,239,217,0.13)', alignItems: 'center', justifyContent: 'center', marginTop: -17, marginRight: -2 },
  heroCup: { position: 'absolute', width: 62, height: 52, borderRadius: 8, backgroundColor: '#E6E3D5', bottom: 40, right: 15, transform: [{ rotate: '-7deg' }], alignItems: 'center', justifyContent: 'flex-start', paddingTop: 7 },
  cupTea: { width: 47, height: 8, borderRadius: 5, backgroundColor: '#9E6032' },
  cupHandle: { position: 'absolute', right: -13, top: 11, width: 19, height: 25, borderRadius: 12, borderWidth: 5, borderColor: '#E6E3D5' },
  heroOrigin: { position: 'absolute', bottom: 13, right: 0, color: '#C8D5C8', fontSize: 7, letterSpacing: 1, fontWeight: '800' },
  heroDecorOne: { position: 'absolute', width: 150, height: 150, borderRadius: 75, borderWidth: 1, borderColor: 'rgba(255,255,255,0.11)', right: -36, top: -55 },
  heroDecorTwo: { position: 'absolute', width: 104, height: 104, borderRadius: 52, backgroundColor: 'rgba(255,255,255,0.035)', right: 100, bottom: -65 },
  section: { marginTop: 30 },
  moodList: { gap: 9 },
  moodListDesktop: { flexDirection: 'row', gap: 12 },
  moodCard: { flexDirection: 'row', alignItems: 'center', padding: 11, backgroundColor: colors.paper, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line },
  moodCardDesktop: { flex: 1, minHeight: 72 },
  moodIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: colors.leafPale, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  moodText: { color: colors.text, fontSize: 13, fontWeight: '700', flex: 1 },
  productRail: { gap: 12, paddingRight: 20 },
  emptyFeature: { padding: 20, borderRadius: radius.md, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  emptyFeatureText: { color: colors.muted, fontSize: 13 },
  emptyFeatureLink: { color: colors.forest, fontWeight: '800', marginTop: 7 },
  promiseCard: { marginTop: 30, borderRadius: radius.lg, padding: 16, backgroundColor: '#EEEFE4', flexDirection: 'row', alignItems: 'center', gap: 12 },
  promiseIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  promiseCopy: { flex: 1 },
  promiseTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  promiseBody: { color: colors.muted, fontSize: 11, lineHeight: 15, marginTop: 3 },
  footerNote: { color: '#A4ACA3', textAlign: 'center', fontSize: 8, fontWeight: '800', letterSpacing: 1.2, marginTop: 24 },
});
