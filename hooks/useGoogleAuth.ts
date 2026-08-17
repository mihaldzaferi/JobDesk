import { useState } from 'react';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { makeRedirectUri } from 'expo-auth-session';
import * as QueryParams from 'expo-auth-session/build/QueryParams';
import { supabase } from '@/lib/supabase';

WebBrowser.maybeCompleteAuthSession();

const GMAIL_SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';

export async function createSessionFromUrl(url: string) {
  const { params, errorCode } = QueryParams.getQueryParams(url);
  if (errorCode) throw new Error(errorCode);

  const { access_token, refresh_token, provider_token, provider_refresh_token } = params;
  if (!access_token || !refresh_token) return null;

  const { data, error } = await supabase.auth.setSession({ access_token, refresh_token });
  if (error) throw error;

  if (provider_token && provider_refresh_token) {
    await storeGoogleTokens(provider_token, provider_refresh_token);
  }

  return data.session;
}

async function storeGoogleTokens(accessToken: string, refreshToken: string) {
  await supabase.functions.invoke('store-google-tokens', {
    body: { access_token: accessToken, refresh_token: refreshToken },
  });
}

export function useGoogleAuth() {
  const [loading, setLoading] = useState(false);

  async function signInWithGoogle() {
    setLoading(true);
    try {
      const redirectTo = makeRedirectUri();
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
          scopes: GMAIL_SCOPE,
          queryParams: { access_type: 'offline', prompt: 'consent' },
        },
      });
      if (error) return { error };
      if (!data?.url) return { error: new Error('No OAuth URL returned') };

      const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (res.type !== 'success') return { error: null };

      await createSessionFromUrl(res.url);
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err : new Error('Google sign-in failed') };
    } finally {
      setLoading(false);
    }
  }

  return { signInWithGoogle, loading };
}

export function useGoogleAuthRedirect() {
  const url = Linking.useLinkingURL();
  if (url) createSessionFromUrl(url).catch(() => {});
}
