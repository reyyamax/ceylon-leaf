import 'react-native-gesture-handler';
import React, { useEffect, useRef, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { ActivityIndicator as NativeActivityIndicator, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Linking from 'expo-linking';
import { clearAuthRedirectFromBrowser, handleAuthRedirect, isAuthRedirectUrl } from './src/lib/authRedirect';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ShopProvider } from './src/context/ShopContext';
import RootNavigator from './src/navigation/RootNavigator';
import { colors } from './src/theme';

type AuthFeedback = {
  status: 'loading' | 'success' | 'error';
  detail?: string;
};

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.forest,
    background: colors.cream,
    card: colors.paper,
    text: colors.ink,
    border: colors.line,
  },
};

export default function App() {
  const [authFeedback, setAuthFeedback] = useState<AuthFeedback | null>(null);
  const handledAuthLinks = useRef(new Set<string>());

  useEffect(() => {
    let mounted = true;
    const processAuthLink = async (url: string) => {
      if (!isAuthRedirectUrl(url) || handledAuthLinks.current.has(url)) return;
      handledAuthLinks.current.add(url);
      if (mounted) setAuthFeedback({ status: 'loading' });
      try {
        const completed = await handleAuthRedirect(url);
        if (!completed) throw new Error('This confirmation link could not be read. Request a fresh email and open the newest link.');
        if (mounted) setAuthFeedback({ status: 'success' });
      } catch (error) {
        if (mounted) setAuthFeedback({
          status: 'error',
          detail: error instanceof Error ? error.message : 'The link may have expired or already been used.',
        });
      } finally {
        clearAuthRedirectFromBrowser();
      }
    };

    void Linking.getInitialURL().then((url) => { if (url) void processAuthLink(url); }).catch(() => undefined);
    const subscription = Linking.addEventListener('url', ({ url }) => { void processAuthLink(url); });
    return () => { mounted = false; subscription.remove(); };
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <View style={styles.canvas}>
          <View style={[styles.appFrame, Platform.OS === 'web' && styles.webFrame]}>
            <ShopProvider>
              <NavigationContainer theme={navigationTheme}>
                <StatusBar style="dark" />
                <RootNavigator />
              </NavigationContainer>
            </ShopProvider>
            {authFeedback ? <AuthResultOverlay feedback={authFeedback} onContinue={() => setAuthFeedback(null)} /> : null}
          </View>
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function AuthResultOverlay({ feedback, onContinue }: { feedback: AuthFeedback; onContinue: () => void }) {
  const isSuccess = feedback.status === 'success';
  const isLoading = feedback.status === 'loading';

  return (
    <View accessibilityViewIsModal style={styles.authResultOverlay}>
      <View style={styles.authResultCard}>
        <View style={[styles.authResultIcon, isSuccess && styles.authResultIconSuccess, feedback.status === 'error' && styles.authResultIconError]}>
          {isLoading
            ? <NativeActivityIndicator size="large" color={colors.forest} />
            : <Text style={styles.authResultIconGlyph}>{isSuccess ? '✓' : '!'}</Text>}
        </View>
        <Text style={styles.authResultEyebrow}>CEYLON LEAF · ACCOUNT</Text>
        <Text style={styles.authResultTitle}>
          {isLoading ? 'Confirming your email…' : isSuccess ? 'Your email is confirmed.' : 'We could not confirm that link.'}
        </Text>
        <Text style={styles.authResultBody}>
          {isLoading
            ? 'Please wait while we securely finish setting up your account.'
            : isSuccess
              ? 'Your Ceylon Leaf account is ready. Continue to the shop and sign in with the email address you just confirmed.'
              : `${feedback.detail || 'The link may have expired or already been used.'} If you are testing locally, start the web app with npm run web before opening a fresh confirmation email.`}
        </Text>
        {!isLoading ? (
          <TouchableOpacity accessibilityRole="button" onPress={onContinue} style={styles.authResultButton}>
            <Text style={styles.authResultButtonText}>{isSuccess ? 'Continue to Ceylon Leaf' : 'Return to the app'}</Text>
          </TouchableOpacity>
        ) : null}
        <Text style={styles.authResultFooter}>A slower kind of tea · Sri Lanka</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  canvas: { flex: 1, width: '100%', alignItems: 'stretch', justifyContent: 'flex-start', backgroundColor: colors.cream },
  appFrame: { flex: 1, width: '100%', maxWidth: '100%', overflow: 'hidden', backgroundColor: colors.cream },
  webFrame: { width: '100%', maxWidth: '100%', marginVertical: 0, borderRadius: 0, borderWidth: 0, borderColor: 'transparent', shadowOpacity: 0, elevation: 0 },
  authResultOverlay: { ...StyleSheet.absoluteFill, zIndex: 1000, elevation: 1000, backgroundColor: 'rgba(244,241,232,0.97)', alignItems: 'center', justifyContent: 'center', padding: 22 },
  authResultCard: { width: '100%', maxWidth: 500, backgroundColor: colors.paper, borderRadius: 28, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 30, paddingVertical: 32, alignItems: 'center', shadowColor: '#18372C', shadowOffset: { width: 0, height: 14 }, shadowOpacity: 0.12, shadowRadius: 28, elevation: 6 },
  authResultIcon: { width: 68, height: 68, borderRadius: 23, backgroundColor: colors.leafPale, alignItems: 'center', justifyContent: 'center' },
  authResultIconSuccess: { backgroundColor: colors.forest },
  authResultIconError: { backgroundColor: colors.dangerPale },
  authResultIconGlyph: { color: colors.paper, fontSize: 35, fontWeight: '800', lineHeight: 40 },
  authResultEyebrow: { color: colors.leaf, fontSize: 9, fontWeight: '900', letterSpacing: 1.5, marginTop: 22 },
  authResultTitle: { color: colors.ink, fontSize: 25, lineHeight: 31, fontWeight: '900', letterSpacing: -0.6, textAlign: 'center', marginTop: 8 },
  authResultBody: { color: colors.muted, fontSize: 13, lineHeight: 20, textAlign: 'center', marginTop: 10, maxWidth: 390 },
  authResultButton: { minHeight: 48, width: '100%', marginTop: 22, borderRadius: 15, backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  authResultButtonText: { color: colors.paper, fontSize: 13, fontWeight: '800' },
  authResultFooter: { color: '#98A198', fontSize: 9, fontWeight: '700', letterSpacing: 0.6, marginTop: 18 },
});
