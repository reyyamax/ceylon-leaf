import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppButton } from '../components/AppButton';
import { useShop } from '../context/ShopContext';
import { colors, formatLkr, radius } from '../theme';
import { RootStackParamList } from '../navigation/types';
import { OrderSummary } from '../types';

type CustomerForm = { customerName: string; phone: string; address: string };
const inputFields: { key: keyof CustomerForm; label: string; placeholder: string; keyboardType: 'default' | 'phone-pad' }[] = [
  { key: 'customerName', label: 'Full name', placeholder: 'Name for the delivery', keyboardType: 'default' },
  { key: 'phone', label: 'Mobile number', placeholder: '07X XXX XXXX', keyboardType: 'phone-pad' },
  { key: 'address', label: 'Delivery address', placeholder: 'House / street, town, district', keyboardType: 'default' },
];

export default function CheckoutScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { cart, placeOrder, totalLkr, subtotalLkr, deliveryLkr } = useShop();
  const { width } = useWindowDimensions();
  const desktopWeb = Platform.OS === 'web' && width >= 960;
  const [form, setForm] = useState<CustomerForm>({ customerName: '', phone: '', address: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [completeOrder, setCompleteOrder] = useState<OrderSummary | null>(null);

  const validate = () => {
    if (form.customerName.trim().length < 2) return 'Please enter the name for this delivery.';
    const digits = form.phone.replace(/\D/g, '');
    if (digits.length < 9 || digits.length > 12) return 'Please enter a valid mobile number.';
    if (form.address.trim().length < 8) return 'Please add a more complete delivery address.';
    if (cart.length === 0) return 'Your bag is empty. Add a product first.';
    return '';
  };

  const submit = async () => {
    const validationError = validate();
    if (validationError) { setError(validationError); return; }
    setError('');
    setLoading(true);
    try {
      const order = await placeOrder({ customerName: form.customerName, phone: form.phone, address: form.address });
      setCompleteOrder(order);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Order could not be placed. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  if (completeOrder) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.successWrap}>
          <View style={styles.successIcon}><Ionicons name="checkmark" size={38} color={colors.paper} /></View>
          <Text style={styles.successEyebrow}>THANK YOU, {completeOrder.customerName.split(' ')[0].toUpperCase()}</Text>
          <Text style={styles.successTitle}>Your tea is on its way.</Text>
          <Text style={styles.successText}>We have received your order. The order reference is shown below; payment is due on delivery.</Text>
          <View style={styles.referenceCard}><Text style={styles.referenceLabel}>ORDER REFERENCE</Text><Text selectable style={styles.referenceValue}>{completeOrder.id}</Text><View style={styles.referenceDivider} /><View style={styles.referenceRow}><Text style={styles.referenceLabel}>TOTAL</Text><Text style={styles.referenceTotal}>{formatLkr(completeOrder.totalLkr)}</Text></View></View>
          <AppButton title="View my orders" onPress={() => navigation.navigate('Tabs', { screen: 'Orders' })} style={styles.successButton} />
          <TouchableOpacity onPress={() => navigation.navigate('Tabs', { screen: 'Home' })} style={styles.homeLink}><Text style={styles.homeLinkText}>Back to home</Text></TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, desktopWeb && styles.contentDesktop]}>
          <View style={styles.topRow}>
            <TouchableOpacity accessibilityLabel="Back to shopping bag" onPress={() => navigation.goBack()} style={styles.backButton}><Ionicons name="arrow-back" size={20} color={colors.ink} /></TouchableOpacity>
            <Text style={styles.topTitle}>CHECKOUT</Text><View style={styles.backButtonPlaceholder} />
          </View>
          <Text style={styles.eyebrow}>JUST A FEW DETAILS</Text>
          <Text style={styles.title}>Where should we send it?</Text>
          <Text style={styles.subtitle}>Your details are used for this order only.</Text>

          <View style={[styles.checkoutColumns, desktopWeb && styles.checkoutColumnsDesktop]}>
            <View style={[styles.checkoutPrimary, desktopWeb && styles.checkoutPrimaryDesktop]}>
              <View style={styles.formCard}>
                {inputFields.map((field) => (
                  <View key={field.key} style={styles.field}>
                    <Text style={styles.label}>{field.label}</Text>
                    <TextInput
                      value={form[field.key]}
                      onChangeText={(value) => setForm((current) => ({ ...current, [field.key]: value }))}
                      placeholder={field.placeholder}
                      placeholderTextColor="#A0AAA2"
                      keyboardType={field.keyboardType}
                      autoCapitalize={field.key === 'phone' ? 'none' : 'words'}
                      style={[styles.input, field.key === 'address' && styles.addressInput]}
                      multiline={field.key === 'address'}
                      textAlignVertical={field.key === 'address' ? 'top' : 'center'}
                    />
                  </View>
                ))}
              </View>
            </View>
            <View style={[styles.checkoutSecondary, desktopWeb && styles.checkoutSecondaryDesktop]}>
              <View style={styles.paymentCard}>
                <View style={styles.paymentIcon}><Ionicons name="cash-outline" size={20} color={colors.forest} /></View>
                <View style={styles.paymentCopy}><Text style={styles.paymentTitle}>Cash on delivery</Text><Text style={styles.paymentBody}>Pay when your order arrives. No card details are needed.</Text></View>
                <Ionicons name="checkmark-circle" size={20} color={colors.success} />
              </View>

              <View style={styles.summaryCard}>
                <Text style={styles.summaryHeading}>Order total</Text>
                <View style={styles.summaryLine}><Text style={styles.summaryLabel}>Items ({cart.reduce((sum, line) => sum + line.quantity, 0)})</Text><Text style={styles.summaryValue}>{formatLkr(subtotalLkr)}</Text></View>
                <View style={styles.summaryLine}><Text style={styles.summaryLabel}>Delivery</Text><Text style={styles.summaryValue}>{deliveryLkr === 0 ? 'Free' : formatLkr(deliveryLkr)}</Text></View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryLine}><Text style={styles.totalLabel}>Pay on delivery</Text><Text style={styles.totalValue}>{formatLkr(totalLkr)}</Text></View>
              </View>
              {error ? <View style={styles.errorBox}><Ionicons name="alert-circle-outline" size={17} color={colors.danger} /><Text style={styles.errorText}>{error}</Text></View> : null}
              <AppButton title="Place order" onPress={() => { void submit(); }} loading={loading} disabled={cart.length === 0} style={styles.placeButton} />
              <Text style={styles.terms}>By placing your order, you agree to be contacted about this delivery.</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  flex: { flex: 1 },
  content: { width: '100%', paddingHorizontal: 19, paddingBottom: 32 },
  contentDesktop: { maxWidth: 1100, alignSelf: 'center', paddingHorizontal: 32, paddingBottom: 42 },
  checkoutColumns: { width: '100%' },
  checkoutColumnsDesktop: { flexDirection: 'row', alignItems: 'flex-start', gap: 20 },
  checkoutPrimary: { width: '100%' },
  checkoutPrimaryDesktop: { flex: 1.1, minWidth: 0 },
  checkoutSecondary: { width: '100%' },
  checkoutSecondaryDesktop: { flex: 0.9, minWidth: 0, marginTop: 19 },
  topRow: { height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  backButton: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  backButtonPlaceholder: { width: 40 },
  topTitle: { color: colors.muted, fontSize: 9, fontWeight: '900', letterSpacing: 1.4 },
  eyebrow: { color: colors.leaf, fontSize: 9, letterSpacing: 1.25, fontWeight: '900', marginBottom: 7 },
  title: { color: colors.ink, fontSize: 25, lineHeight: 31, fontWeight: '800', letterSpacing: -0.6 },
  subtitle: { color: colors.muted, fontSize: 12, marginTop: 5 },
  formCard: { backgroundColor: colors.paper, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.line, marginTop: 19 },
  field: { marginBottom: 14 },
  label: { color: colors.text, fontSize: 11, fontWeight: '800', marginBottom: 7 },
  input: { minHeight: 47, backgroundColor: '#FBFBF8', borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 12, color: colors.text, fontSize: 13 },
  addressInput: { minHeight: 80, paddingTop: 12 },
  paymentCard: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 13, marginTop: 14, backgroundColor: '#E9EFE6', borderRadius: radius.md },
  paymentIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  paymentCopy: { flex: 1 },
  paymentTitle: { color: colors.ink, fontSize: 12, fontWeight: '800' },
  paymentBody: { color: colors.muted, fontSize: 10, lineHeight: 14, marginTop: 3 },
  summaryCard: { backgroundColor: colors.paper, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 16, marginTop: 15 },
  summaryHeading: { color: colors.ink, fontSize: 14, fontWeight: '800', marginBottom: 8 },
  summaryLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  summaryLabel: { color: colors.muted, fontSize: 11 },
  summaryValue: { color: colors.text, fontSize: 11, fontWeight: '700' },
  summaryDivider: { height: 1, backgroundColor: colors.line, marginVertical: 6 },
  totalLabel: { color: colors.ink, fontSize: 12, fontWeight: '800' },
  totalValue: { color: colors.forest, fontSize: 15, fontWeight: '900' },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: 7, padding: 11, backgroundColor: colors.dangerPale, borderRadius: 12, marginTop: 13 },
  errorText: { color: colors.danger, fontSize: 11, lineHeight: 15, flex: 1 },
  placeButton: { marginTop: 15 },
  terms: { color: colors.muted, fontSize: 9, textAlign: 'center', lineHeight: 14, marginTop: 10, marginHorizontal: 18 },
  successWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 25 },
  successIcon: { width: 76, height: 76, borderRadius: 27, backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center' },
  successEyebrow: { color: colors.leaf, fontSize: 9, fontWeight: '900', letterSpacing: 1.4, marginTop: 24 },
  successTitle: { color: colors.ink, fontSize: 27, lineHeight: 32, fontWeight: '800', textAlign: 'center', marginTop: 8 },
  successText: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'center', maxWidth: 270, marginTop: 8 },
  referenceCard: { width: '100%', backgroundColor: colors.paper, borderRadius: radius.lg, padding: 17, borderWidth: 1, borderColor: colors.line, marginTop: 22 },
  referenceLabel: { color: colors.muted, fontSize: 8, fontWeight: '900', letterSpacing: 1.1 },
  referenceValue: { color: colors.ink, fontSize: 15, fontWeight: '900', marginTop: 6 },
  referenceDivider: { height: 1, backgroundColor: colors.line, marginVertical: 13 },
  referenceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  referenceTotal: { color: colors.forest, fontSize: 16, fontWeight: '900' },
  successButton: { width: '100%', marginTop: 19 },
  homeLink: { marginTop: 14, padding: 8 },
  homeLinkText: { color: colors.forest, fontSize: 12, fontWeight: '800' },
});
