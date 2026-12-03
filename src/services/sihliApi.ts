import { Capacitor } from '@capacitor/core';
import { auth } from '../firebase';

export const WEB_APP_ORIGIN =
  'https://ais-dev-264wpnam62n2ypcxdpz7qm-227657462803.europe-west2.run.app';
export const SHARED_WEB_APP_ORIGIN =
  'https://ais-pre-264wpnam62n2ypcxdpz7qm-227657462803.europe-west2.run.app';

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
    const resp = await fetch(`${origin}/api/public/bootstrap`, {
      method: 'GET',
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
    const resp = await fetch(`${apiBase}${path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: 'no-store',
      redirect: 'error',
    });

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
