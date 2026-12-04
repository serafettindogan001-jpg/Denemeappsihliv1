import { Capacitor } from '@capacitor/core';
import { auth } from '../firebase';

export const WEB_APP_ORIGIN =
  'https://ais-dev-beaffmljlhekxzrxo7wsis-810987342812.europe-west2.run.app';
export const SHARED_WEB_APP_ORIGIN =
  'https://ais-pre-beaffmljlhekxzrxo7wsis-810987342812.europe-west2.run.app';

const ENV_API_BASE = (() => {
  try {
    const val = (import.meta as { env?: Record<string, string | undefined> }).env
      ?.VITE_API_BASE_URL;
    return typeof val === 'string' ? val.trim().replace(/\/+$/, '') : '';
  } catch {
    return '';
  }
})();

let resolvedNativeApiBase: string | null | undefined;
let resolvingNativeApiPromise: Promise<string | null> | null = null;

async function probeApiOrigin(origin: string): Promise<boolean> {
  if (!origin) return false;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 2200);
  try {
    const resp = await fetch(`${origin}/api/public/bootstrap?_ts=${Date.now()}`, {
      method: 'GET',
      headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' },
      cache: 'no-store',
      redirect: 'error',
      signal: controller.signal,
    });
    if (!resp.ok) return false;
    const ct = resp.headers.get('content-type') || '';
    return ct.includes('application/json');
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

async function resolveApiBase(): Promise<string | null> {
  if (!Capacitor.isNativePlatform()) {
    return ENV_API_BASE || '';
  }
  if (resolvedNativeApiBase !== undefined) {
    return resolvedNativeApiBase;
  }
  if (resolvingNativeApiPromise) {
    return resolvingNativeApiPromise;
  }

  resolvingNativeApiPromise = (async () => {
    const candidates = [ENV_API_BASE, SHARED_WEB_APP_ORIGIN].filter(Boolean);
    for (const candidate of candidates) {
      if (await probeApiOrigin(candidate)) {
        resolvedNativeApiBase = candidate;
        return candidate;
      }
    }
    resolvedNativeApiBase = null;
    return null;
  })().finally(() => {
    resolvingNativeApiPromise = null;
  });

  return resolvingNativeApiPromise;
}

const API_TOKEN_STORAGE_KEY = 'sihli-api-token-v1';

let memorySessionToken: string | null = (() => {
  try {
    if (typeof window === 'undefined') return null;
    const fromLocal = window.localStorage.getItem(API_TOKEN_STORAGE_KEY);
    if (fromLocal) return fromLocal;
    const fromSession = window.sessionStorage.getItem(API_TOKEN_STORAGE_KEY);
    if (fromSession) {
      window.localStorage.setItem(API_TOKEN_STORAGE_KEY, fromSession);
      return fromSession;
    }
    return null;
  } catch {
    return null;
  }
})();

export function setApiSessionToken(token: string | null): void {
  memorySessionToken = token;
  try {
    if (typeof window !== 'undefined') {
      if (token) {
        window.localStorage.setItem(API_TOKEN_STORAGE_KEY, token);
        window.sessionStorage.setItem(API_TOKEN_STORAGE_KEY, token);
      } else {
        window.localStorage.removeItem(API_TOKEN_STORAGE_KEY);
        window.sessionStorage.removeItem(API_TOKEN_STORAGE_KEY);
      }
    }
  } catch {
    // Ignore storage errors
  }
}

export async function getActiveAuthToken(
  forceRefresh = false,
  preferFirebaseIdToken = false
): Promise<string | null> {
  if (!memorySessionToken && typeof window !== 'undefined') {
    try {
      memorySessionToken =
        window.localStorage.getItem(API_TOKEN_STORAGE_KEY) ||
        window.sessionStorage.getItem(API_TOKEN_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  if (preferFirebaseIdToken) {
    try {
      await auth.authStateReady();
    } catch {
      // Ignore auth readiness failure
    }
    if (auth.currentUser) {
      try {
        const idToken = await auth.currentUser.getIdToken(forceRefresh);
        if (idToken) return idToken;
      } catch {
        // Fallback to signed session token
      }
    }
    return memorySessionToken;
  }

  if (memorySessionToken) {
    return memorySessionToken;
  }

  try {
    await auth.authStateReady();
  } catch {
    // Ignore auth readiness failure and fall back to stored token
  }
  if (auth.currentUser) {
    try {
      const idToken = await auth.currentUser.getIdToken(forceRefresh);
      if (idToken) return idToken;
    } catch {
      // Ignore Firebase ID token error
    }
  }
  return memorySessionToken;
}

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
  unreachable?: boolean;
}

export function isUnreachableApiResult<T>(res: ApiResult<T>): boolean {
  if (res.ok) return false;
  if (res.unreachable || res.status === 0) return true;
  if (!res.data && (res.status === 404 || res.status === 405 || res.status >= 500)) {
    return true;
  }
  return false;
}

export async function apiRequest<T = unknown>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    body?: unknown;
    requireToken?: boolean;
    preferFirebaseIdToken?: boolean;
  } = {}
): Promise<ApiResult<T>> {
  const apiBase = await resolveApiBase();
  if (apiBase === null) {
    return {
      ok: false,
      status: 0,
      unreachable: true,
      error: 'Doğrudan bulut veritabanı bağlantısı kullanılıyor.',
    };
  }

  const method = options.method || 'GET';
  const executeFetch = async (token: string | null): Promise<Response> => {
    const headers: Record<string, string> = {};
    if (method === 'GET') {
      headers['Cache-Control'] = 'no-cache';
      headers['Pragma'] = 'no-cache';
    }
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const separator = path.includes('?') ? '&' : '?';
    const requestUrl =
      method === 'GET' ? `${apiBase}${path}${separator}_ts=${Date.now()}` : `${apiBase}${path}`;
    return fetch(requestUrl, {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: 'no-store',
      redirect: 'error',
    });
  };

  let token = await getActiveAuthToken(false, Boolean(options.preferFirebaseIdToken));
  if (!token && options.requireToken) {
    return { ok: false, status: 401, error: 'Oturum doğrulaması gerekli.' };
  }

  try {
    let resp = await executeFetch(token);
    if (resp.status === 401 && options.requireToken && auth.currentUser) {
      const refreshed = await getActiveAuthToken(true, true);
      if (refreshed && refreshed !== token) {
        token = refreshed;
        resp = await executeFetch(token);
      }
      if (resp.status === 401 && memorySessionToken && memorySessionToken !== token) {
        resp = await executeFetch(memorySessionToken);
      }
    }

    const text = await resp.text();
    let parsed: Record<string, unknown> | undefined;
    try {
      parsed = text ? (JSON.parse(text) as Record<string, unknown>) : undefined;
    } catch {
      parsed = undefined;
    }

    if (!resp.ok) {
      const unreachable = !parsed && (resp.status === 404 || resp.status === 405 || resp.status >= 500);
      const errMsg =
        (parsed && typeof parsed.error === 'string' && parsed.error) ||
        (parsed && typeof parsed.message === 'string' && parsed.message) ||
        `Sunucu hatası (${resp.status})`;
      return {
        ok: false,
        status: resp.status,
        data: parsed as T,
        error: errMsg,
        unreachable,
      };
    }

    if (!parsed && text.trim().startsWith('<')) {
      return {
        ok: false,
        status: 0,
        unreachable: true,
        error: 'Sunucu yanıtı alınamadı.',
      };
    }

    return { ok: true, status: resp.status, data: parsed as T };
  } catch {
    return {
      ok: false,
      status: 0,
      unreachable: true,
      error: 'Sunucu bağlantısı kurulamadı. Lütfen internet bağlantınızı kontrol edin.',
    };
  }
}
