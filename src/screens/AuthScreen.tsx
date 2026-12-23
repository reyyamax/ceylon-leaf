import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppButton } from '../components/AppButton';
import { useShop } from '../context/ShopContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { colors, radius } from '../theme';
import { RootStackParamList } from '../navigation/types';

type AuthMode = 'signin' | 'signup';

type AuthFieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  keyboardType?: 'default' | 'email-address';
  secureTextEntry?: boolean;
  autoCapitalize?: 'none' | 'words';
};

function AuthField({ label, value, onChangeText, placeholder, keyboardType = 'default', secureTextEntry = false, autoCapitalize = 'none' }: AuthFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9BA49D"
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        style={styles.input}
      />
    </View>
  );
}

export default function AuthScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { signInCustomer, signUpCustomer } = useShop();
  const [mode, setMode] = useState<AuthMode>('signup');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const { width } = useWindowDimensions();
  const desktopWeb = Platform.OS === 'web' && width >= 900;

  const handleSubmit = async () => {
    setError('');
    setNotice('');
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) { setError('Enter a valid email address.'); return; }
    if (mode === 'signup') {
      if (fullName.trim().length < 2) { setError('Enter your name.'); return; }
      if (password.length < 8) { setError('Use a password with at least 8 characters.'); return; }
      if (password !== confirmPassword) { setError('The passwords do not match.'); return; }
    } else if (!password) {
      setError('Enter your password.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const result = await signUpCustomer(fullName, cleanEmail, password);
        if (result.requiresEmailConfirmation) {
          setMode('signin');
          setPassword('');
          setConfirmPassword('');
          setNotice(`We sent a confirmation link to ${cleanEmail}. Open it on this device to finish creating your account, then sign in here.${Platform.OS === 'web' ? ' Keep the Ceylon Leaf web app running while you confirm.' : ''}`);
        } else {
          navigation.goBack();
        }
      } else {
        await signInCustomer(cleanEmail, password);
        navigation.goBack();
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'We could not complete that request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const chooseMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError('');
    setNotice('');
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, desktopWeb && styles.contentDesktop]}>
          <View style={styles.topRow}>
            <TouchableOpacity accessibilityLabel="Go back" onPress={() => navigation.goBack()} style={styles.backButton}><Ionicons name="arrow-back" size={19} color={colors.ink} /></TouchableOpacity>
            <Text style={styles.topLabel}>CEYLON LEAF ACCOUNT</Text>
            <View style={styles.backSpacer} />
          </View>

          <View style={styles.brandCard}>
            <View style={styles.brandMark}><Ionicons name="leaf" size={22} color={colors.paper} /></View>
            <Text style={styles.brandEyebrow}>A LITTLE SPACE FOR YOU</Text>
            <Text style={styles.title}>{mode === 'signup' ? 'Make it yours.' : 'Welcome back.'}</Text>
            <Text style={styles.subtitle}>{mode === 'signup' ? 'Create an account to keep your order history close.' : 'Sign in to see your orders and continue your tea ritual.'}</Text>
            <View style={styles.brandRing} />
          </View>

          <View style={styles.modeSwitch}>
            <TouchableOpacity onPress={() => chooseMode('signup')} style={[styles.modeButton, mode === 'signup' && styles.modeButtonActive]}><Text style={[styles.modeText, mode === 'signup' && styles.modeTextActive]}>Create account</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => chooseMode('signin')} style={[styles.modeButton, mode === 'signin' && styles.modeButtonActive]}><Text style={[styles.modeText, mode === 'signin' && styles.modeTextActive]}>Sign in</Text></TouchableOpacity>
          </View>

          <View style={styles.formCard}>
            {mode === 'signup' ? <AuthField label="Your name" value={fullName} onChangeText={setFullName} placeholder="How should we greet you?" autoCapitalize="words" /> : null}
            <AuthField label="Email address" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" />
            <AuthField label="Password" value={password} onChangeText={setPassword} placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'} secureTextEntry />
            {mode === 'signup' ? <AuthField label="Confirm password" value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Enter your password again" secureTextEntry /> : null}

            {notice ? <View style={styles.noticeBox}><Ionicons name="mail-unread-outline" size={18} color={colors.forest} /><Text style={styles.noticeText}>{notice}</Text></View> : null}
            {error ? <View style={styles.errorBox}><Ionicons name="alert-circle-outline" size={17} color={colors.danger} /><Text style={styles.errorText}>{error}</Text></View> : null}
            {!isSupabaseConfigured ? <View style={styles.errorBox}><Ionicons name="cloud-offline-outline" size={17} color={colors.danger} /><Text style={styles.errorText}>Account services are unavailable until Supabase is configured.</Text></View> : null}
            <AppButton title={mode === 'signup' ? 'Create my account' : 'Sign in'} onPress={() => { void handleSubmit(); }} loading={loading} disabled={!isSupabaseConfigured} style={styles.submitButton} />
            <View style={styles.securityNote}><Ionicons name="shield-checkmark-outline" size={15} color={colors.leaf} /><Text style={styles.securityText}>Your password is handled securely by Supabase Auth.</Text></View>
          </View>

          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.guestLink}><Text style={styles.guestLinkText}>Continue browsing as a guest</Text></TouchableOpacity>
          <Text style={styles.footer}>CEYLON LEAF · MADE FOR A MOMENT OF CALM</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  flex: { flex: 1 },
  content: { width: '100%', paddingHorizontal: 19, paddingBottom: 28 },
  contentDesktop: { maxWidth: 620, alignSelf: 'center', paddingHorizontal: 32, paddingTop: 18 },
  topRow: { height: 53, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backButton: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  topLabel: { color: colors.muted, fontSize: 8, fontWeight: '900', letterSpacing: 1.2 },
  backSpacer: { width: 40 },
  brandCard: { backgroundColor: colors.forest, borderRadius: 23, padding: 19, overflow: 'hidden', marginTop: 13, position: 'relative' },
  brandMark: { width: 47, height: 47, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.13)', marginBottom: 17, zIndex: 1 },
  brandEyebrow: { color: '#C6D8C6', fontSize: 8, fontWeight: '900', letterSpacing: 1.25, zIndex: 1 },
  title: { color: colors.paper, fontSize: 26, lineHeight: 31, letterSpacing: -0.7, fontWeight: '900', marginTop: 6, zIndex: 1 },
  subtitle: { color: '#DCE6DC', fontSize: 11, lineHeight: 17, marginTop: 7, maxWidth: 290, zIndex: 1 },
  brandRing: { position: 'absolute', width: 170, height: 170, borderRadius: 85, borderWidth: 1, borderColor: 'rgba(255,255,255,0.11)', right: -68, top: -74 },
  modeSwitch: { flexDirection: 'row', backgroundColor: '#EBE9E1', padding: 4, borderRadius: 15, marginTop: 18 },
  modeButton: { flex: 1, minHeight: 41, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  modeButtonActive: { backgroundColor: colors.paper, shadowColor: '#263A2E', shadowOpacity: 0.07, shadowRadius: 6, elevation: 1 },
  modeText: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  modeTextActive: { color: colors.forest, fontWeight: '900' },
  formCard: { backgroundColor: colors.paper, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.line, marginTop: 13 },
  field: { marginBottom: 13 },
  label: { color: colors.text, fontSize: 10, fontWeight: '900', marginBottom: 6 },
  input: { minHeight: 47, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: '#FBFBF8', color: colors.text, fontSize: 12, paddingHorizontal: 12 },
  noticeBox: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', backgroundColor: colors.leafPale, borderRadius: 12, padding: 11, marginBottom: 12 },
  noticeText: { flex: 1, color: colors.forest, fontSize: 10, lineHeight: 15, fontWeight: '600' },
  errorBox: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', backgroundColor: colors.dangerPale, borderRadius: 12, padding: 11, marginBottom: 12 },
  errorText: { flex: 1, color: colors.danger, fontSize: 10, lineHeight: 15 },
  submitButton: { marginTop: 3 },
  securityNote: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 12 },
  securityText: { color: colors.muted, fontSize: 9 },
  guestLink: { alignItems: 'center', paddingVertical: 16 },
  guestLinkText: { color: colors.forest, fontSize: 11, fontWeight: '800' },
  footer: { textAlign: 'center', color: '#9CA59D', fontSize: 8, fontWeight: '800', letterSpacing: 1, marginTop: 2 },
});
