import type { SpotifyTokenSet } from './types';
import { getStoredClientId, getStoredTokens, saveStoredClientId, saveStoredTokens, clearStoredTokens } from './storage';

const SPOTIFY_AUTH_URL = 'https://accounts.spotify.com/authorize';
const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token';
const SCOPES = ['user-library-read', 'user-read-private'];

const PKCE_VERIFIER_KEY = 'listening_era_pkce_verifier';
const PKCE_STATE_KEY = 'listening_era_pkce_state';

export function getRedirectUri(): string {
  return `${window.location.origin}/callback`;
}

export function isLoopbackLocalhostWarning(): boolean {
  return window.location.hostname === 'localhost';
}

export function getDefaultClientId(): string {
  const stored = getStoredClientId();
  if (stored) return stored;
  const fromEnv = import.meta.env.VITE_SPOTIFY_CLIENT_ID;
  return typeof fromEnv === 'string' ? fromEnv.trim() : '';
}

function generateRandomString(length: number): string {
  const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  const values = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(values, (v) => charset[v % charset.length]).join('');
}

async function sha256Base64Url(plain: string): Promise<string> {
  const data = new TextEncoder().encode(plain);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function beginSpotifyLogin(clientId: string): Promise<void> {
  const trimmed = clientId.trim();
  if (!trimmed) {
    throw new Error('Enter your Spotify Client ID before connecting.');
  }

  saveStoredClientId(trimmed);

  const verifier = generateRandomString(64);
  const challenge = await sha256Base64Url(verifier);
  const state = generateRandomString(24);

  sessionStorage.setItem(PKCE_VERIFIER_KEY, verifier);
  sessionStorage.setItem(PKCE_STATE_KEY, state);

  const params = new URLSearchParams({
    client_id: trimmed,
    response_type: 'code',
    redirect_uri: getRedirectUri(),
    code_challenge_method: 'S256',
    code_challenge: challenge,
    state,
    scope: SCOPES.join(' ')
  });

  window.location.assign(`${SPOTIFY_AUTH_URL}?${params.toString()}`);
}

export async function handleSpotifyCallbackIfPresent(): Promise<{
  handled: boolean;
  tokens?: SpotifyTokenSet;
  error?: string;
}> {
  const url = new URL(window.location.href);
  const code = url.searchParams.get('code');
  const error = url.searchParams.get('error');
  const returnedState = url.searchParams.get('state');

  if (!code && !error) {
    return { handled: false };
  }

  // Clean callback URL without reloading
  window.history.replaceState({}, document.title, '/');

  if (error) {
    return {
      handled: true,
      error: error === 'access_denied' ? 'Spotify authorization was cancelled.' : `Spotify returned an error: ${error}`
    };
  }

  const expectedState = sessionStorage.getItem(PKCE_STATE_KEY);
  const verifier = sessionStorage.getItem(PKCE_VERIFIER_KEY);
  sessionStorage.removeItem(PKCE_STATE_KEY);
  sessionStorage.removeItem(PKCE_VERIFIER_KEY);

  if (!expectedState || returnedState !== expectedState) {
    return { handled: true, error: 'Authorization state mismatch. Try connecting again.' };
  }

  if (!verifier) {
    return { handled: true, error: 'Missing PKCE verifier in session. Try connecting again.' };
  }

  const clientId = getDefaultClientId();
  if (!clientId) {
    return { handled: true, error: 'Missing Spotify Client ID. Enter it and reconnect.' };
  }

  const body = new URLSearchParams({
    client_id: clientId,
    grant_type: 'authorization_code',
    code: code!,
    redirect_uri: getRedirectUri(),
    code_verifier: verifier
  });

  const response = await fetch(SPOTIFY_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    return {
      handled: true,
      error: `Token exchange failed (${response.status}). Check that your Redirect URI matches ${getRedirectUri()}. ${detail}`.trim()
    };
  }

  const json = (await response.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
  };

  const tokens: SpotifyTokenSet = {
    accessToken: json.access_token,
    refreshToken: json.refresh_token ?? null,
    expiresAt: Date.now() + Math.max(60, json.expires_in - 60) * 1000,
    clientId
  };

  saveStoredTokens(tokens);
  return { handled: true, tokens };
}

export async function getValidAccessToken(): Promise<string | null> {
  const tokens = getStoredTokens();
  if (!tokens) return null;

  if (Date.now() < tokens.expiresAt) {
    return tokens.accessToken;
  }

  if (!tokens.refreshToken) {
    clearStoredTokens();
    return null;
  }

  const body = new URLSearchParams({
    client_id: tokens.clientId,
    grant_type: 'refresh_token',
    refresh_token: tokens.refreshToken
  });

  const response = await fetch(SPOTIFY_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  });

  if (!response.ok) {
    clearStoredTokens();
    return null;
  }

  const json = (await response.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
  };

  const refreshed: SpotifyTokenSet = {
    accessToken: json.access_token,
    refreshToken: json.refresh_token ?? tokens.refreshToken,
    expiresAt: Date.now() + Math.max(60, json.expires_in - 60) * 1000,
    clientId: tokens.clientId
  };

  saveStoredTokens(refreshed);
  return refreshed.accessToken;
}

export function disconnectSpotify(): void {
  clearStoredTokens();
}
