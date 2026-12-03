import { Capacitor } from '@capacitor/core';
import { auth } from '../firebase';

export const WEB_APP_ORIGIN =
  'https://ais-dev-264wpnam62n2ypcxdpz7qm-227657462803.europe-west2.run.app';

const API_BASE = Capacitor.isNativePlatform() ? WEB_APP_ORIGIN : '';

let memorySessionToken: string | null = (() => {
  try {
    return typeof window !== 'undefined'
      ? window.sessionStorage.getItem('sihli-api-token-v1')
      : null;
  } catch {
    return null;
  }
})();

export function setApiSessionToken(token: string | null): void {
  memorySessionToken = token;
  try {
    if (typeof window !== 'undefined') {
      if (token) {
        window.sessionStorage.setItem('sihli-api-token-v1', token);
      } else {
        window.sessionStorage.removeItem('sihli-api-token-v1');
      }
    }
  } catch {
    // Ignore storage errors
  }
}

export async function getActiveAuthToken(): Promise<string | null> {
  if (auth.currentUser) {
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      // Fallback to signed session token
    }
  }
  return memorySessionToken;
}

export async function apiRequest<T = unknown>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    body?: unknown;
    requireToken?: boolean;
  } = {}
): Promise<{ ok: boolean; status: number; data?: T; error?: string }> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const token = await getActiveAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  } else if (options.requireToken) {
    return { ok: false, status: 401, error: 'Oturum doğrulaması gerekli.' };
  }

  try {
    const resp = await fetch(`${API_BASE}${path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: 'no-store',
    });

    const text = await resp.text();
    let parsed: Record<string, unknown> | undefined;
    try {
      parsed = text ? (JSON.parse(text) as Record<string, unknown>) : undefined;
    } catch {
      parsed = undefined;
    }

    if (!resp.ok) {
      const errMsg =
        (parsed && typeof parsed.error === 'string' && parsed.error) ||
        (parsed && typeof parsed.message === 'string' && parsed.message) ||
        `Sunucu hatası (${resp.status})`;
      return { ok: false, status: resp.status, data: parsed as T, error: errMsg };
    }

    return { ok: true, status: resp.status, data: parsed as T };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : 'Sunucu bağlantısı kurulamadı.',
    };
  }
}
