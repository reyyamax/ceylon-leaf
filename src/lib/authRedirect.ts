import * as Linking from 'expo-linking';
import { Platform } from 'react-native';
import type { EmailOtpType } from '@supabase/supabase-js';
import { supabase } from './supabase';

const AUTH_REDIRECT_KEYS = [
  'code',
  'token_hash',
  'access_token',
  'refresh_token',
  'error',
  'error_description',
  'error_code',
  'type',
];

/**
 * The browser should return to the exact origin that launched the app. In a
 * local Expo Web run this is the active localhost port; on native we use the
 * Ceylon Leaf deep-link callback (or the current Expo Go callback URL).
 */
export function getAuthRedirectUrl() {
  return Platform.OS === 'web' ? Linking.createURL('') : Linking.createURL('auth/callback');
}

function getParameter(url: URL, key: string) {
  const fromQuery = url.searchParams.get(key);
  if (fromQuery) return fromQuery;
  const hash = url.hash.startsWith('#') ? url.hash.slice(1) : url.hash;
  return new URLSearchParams(hash).get(key);
}

export function isAuthRedirectUrl(rawUrl: string): boolean {
  try {
    const url = new URL(rawUrl);
    const authValues = ['code', 'token_hash', 'access_token', 'refresh_token', 'error', 'error_description', 'error_code'];
    return authValues.some((key) => getParameter(url, key) !== null);
  } catch {
    return false;
  }
}

/** Remove one-time codes/tokens from the browser address bar after processing. */
export function clearAuthRedirectFromBrowser() {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.history?.replaceState) return;
  try {
    const url = new URL(window.location.href);
    const hashParams = new URLSearchParams(url.hash.startsWith('#') ? url.hash.slice(1) : url.hash);
    AUTH_REDIRECT_KEYS.forEach((key) => {
      url.searchParams.delete(key);
      hashParams.delete(key);
    });
    const cleanHash = hashParams.toString();
    const cleanUrl = `${url.pathname}${url.search}${cleanHash ? `#${cleanHash}` : ''}`;
    window.history.replaceState({}, document.title, cleanUrl);
  } catch {
    // A malformed callback URL should not prevent the app from showing a result.
  }
}

export async function handleAuthRedirect(rawUrl: string): Promise<boolean> {
  if (!supabase) return false;
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return false;
  }

  const errorDescription = getParameter(url, 'error_description') ?? getParameter(url, 'error');
  if (errorDescription) throw new Error(errorDescription.replace(/\+/g, ' '));

  const code = getParameter(url, 'code');
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) throw error;
    return true;
  }

  const tokenHash = getParameter(url, 'token_hash');
  const otpType = getParameter(url, 'type') as EmailOtpType | null;
  if (tokenHash && otpType) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: otpType });
    if (error) throw error;
    return true;
  }

  const accessToken = getParameter(url, 'access_token');
  const refreshToken = getParameter(url, 'refresh_token');
  if (accessToken && refreshToken) {
    const { error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
    if (error) throw error;
    return true;
  }
  return false;
}
