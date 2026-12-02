import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { PushNotifications } from '@capacitor/push-notifications';
import type { NavTab, ScheduledNotificationRecord } from '../types/sihli';

export type PhoneNotificationPermission = 'granted' | 'denied' | 'default' | 'unsupported';

const VALID_NAV_TABS = new Set<NavTab>([
  'home',
  'reservations',
  'store',
  'announcements',
  'services',
  'profile',
  'dashboard',
]);

let latestNavigateHandler: ((tab: NavTab) => void) | null = null;
let pendingDeepLinkTab: NavTab | null = null;
let nativeListenersRegistered = false;
let swListenerRegistered = false;

function normalizeNavTab(raw: unknown): NavTab {
  if (typeof raw === 'string' && VALID_NAV_TABS.has(raw as NavTab)) {
    return raw as NavTab;
  }
  return 'home';
}

function handleIncomingNavigation(rawTab: unknown): void {
  const tab = normalizeNavTab(rawTab);
  if (latestNavigateHandler) {
    latestNavigateHandler(tab);
  } else {
    pendingDeepLinkTab = tab;
  }
}

function hashIdToInt(rawId: string): number {
  let hash = 0;
  for (let i = 0; i < rawId.length; i++) {
    hash = (hash * 31 + rawId.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 2147483000 || Math.floor(Date.now() % 1000000);
}

export function getPhoneNotificationPermission(): PhoneNotificationPermission {
  if (typeof window === 'undefined') return 'unsupported';
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission as PhoneNotificationPermission;
}

export async function ensureAndroidNotificationChannel(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.createChannel({
      id: 'sihli-genel',
      name: 'Şıhlı Derneği Bildirimleri',
      description: 'Duyurular, taziye, etkinlik ve üye bildirimleri (kilit ekranı aktif)',
      importance: 4, // HIGH importance -> heads-up & lock screen
      visibility: 1, // PUBLIC visibility -> visible on lock screen
      vibration: true,
      lights: true,
      lightColor: '#981F35',
      sound: 'default',
    });
  } catch {
    // Ignore when not supported
  }
}

export async function registerNotificationServiceWorker(
  onNavigateTab?: (tab: NavTab) => void
): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined') return null;

  if (onNavigateTab) {
    latestNavigateHandler = onNavigateTab;
    if (pendingDeepLinkTab) {
      const queuedTab = pendingDeepLinkTab;
      pendingDeepLinkTab = null;
      onNavigateTab(queuedTab);
    }
  }

  // Handle ?tab=... deep link when opened via PWA Service Worker notification click
  try {
    const url = new URL(window.location.href);
    const urlTab = url.searchParams.get('tab');
    if (urlTab && VALID_NAV_TABS.has(urlTab as NavTab)) {
      url.searchParams.delete('tab');
      const cleaned = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState({}, '', cleaned || '/');
      handleIncomingNavigation(urlTab);
    }
  } catch {
    // Ignore URL parsing errors
  }

  await ensureAndroidNotificationChannel();

  if (Capacitor.isNativePlatform() && !nativeListenersRegistered) {
    nativeListenersRegistered = true;
    try {
      await LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
        const targetTab = event.notification.extra?.targetTab;
        handleIncomingNavigation(targetTab);
      });
    } catch {
      nativeListenersRegistered = false;
    }

    try {
      await PushNotifications.addListener('pushNotificationActionPerformed', (event) => {
        const data = event.notification.data as { targetTab?: unknown } | undefined;
        handleIncomingNavigation(data?.targetTab);
      });

      await PushNotifications.addListener('pushNotificationReceived', (notification) => {
        const data = notification.data as { targetTab?: unknown } | undefined;
        void dispatchPhoneNotification({
          id: notification.id || `push-${Date.now()}`,
          title: notification.title || 'Şıhlı Derneği',
          body: notification.body || 'Yeni bildiriminiz var.',
          targetTab: normalizeNavTab(data?.targetTab || 'announcements'),
        });
      });
    } catch {
      // Push listener optional when google-services.json is absent
    }
  }

  if (!('serviceWorker' in navigator)) return null;

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });

    if (!swListenerRegistered) {
      swListenerRegistered = true;
      navigator.serviceWorker.addEventListener('message', (event) => {
        const data = event.data as { type?: string; targetTab?: NavTab } | undefined;
        if (data?.type === 'NAVIGATE_TAB' && data.targetTab) {
          handleIncomingNavigation(data.targetTab);
        }
      });
    }

    const regWithSync = registration as ServiceWorkerRegistration & {
      periodicSync?: { register?: (tag: string, opts: { minInterval: number }) => Promise<void> };
    };
    regWithSync.periodicSync
      ?.register?.('sihli-scheduled-notifications', { minInterval: 15 * 60 * 1000 })
      .catch(() => undefined);

    return registration;
  } catch {
    return null;
  }
}

export async function requestPhoneNotificationPermission(): Promise<PhoneNotificationPermission> {
  if (typeof window === 'undefined') return 'unsupported';

  await ensureAndroidNotificationChannel();

  if (Capacitor.isNativePlatform()) {
    try {
      const current = await LocalNotifications.checkPermissions();
      const res =
        current.display === 'granted'
          ? current
          : await LocalNotifications.requestPermissions();

      try {
        const pushPerm = await PushNotifications.checkPermissions();
        const pushRes =
          pushPerm.receive === 'granted'
            ? pushPerm
            : await PushNotifications.requestPermissions();
        if (pushRes.receive === 'granted') {
          await PushNotifications.register();
        }
      } catch {
        // Push registration optional if google-services.json is absent
      }

      if (res.display === 'granted') return 'granted';
      if (res.display === 'denied') return 'denied';
    } catch {
      // Fall back to Web Notification API
    }
  }

  if (!('Notification' in window)) return 'unsupported';
  try {
    const result = await Notification.requestPermission();
    return result as PhoneNotificationPermission;
  } catch {
    return getPhoneNotificationPermission();
  }
}

export async function dispatchPhoneNotification(payload: {
  id: string;
  title: string;
  body: string;
  targetTab?: NavTab;
}): Promise<void> {
  if (typeof window === 'undefined') return;

  const targetTab = normalizeNavTab(payload.targetTab || 'home');

  if (Capacitor.isNativePlatform()) {
    try {
      await ensureAndroidNotificationChannel();
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display !== 'granted') {
        const asked = await LocalNotifications.requestPermissions();
        if (asked.display !== 'granted') return;
      }

      // Omit `schedule` for immediate notifications so Android delivers instantly via NotificationManagerCompat
      await LocalNotifications.schedule({
        notifications: [
          {
            id: hashIdToInt(payload.id),
            title: payload.title,
            body: payload.body,
            largeBody: payload.body,
            channelId: 'sihli-genel',
            smallIcon: 'pwa_badge_96x96',
            iconColor: '#981F35',
            autoCancel: true,
            extra: { targetTab },
          },
        ],
      });
      return;
    } catch {
      // Fall back to Service Worker / Web Notifications
    }
  }

  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.showNotification(payload.title, {
            body: payload.body,
            icon: '/pwa-192x192.png',
            badge: '/pwa-badge-96x96.png',
            tag: payload.id,
            data: { targetTab, url: `/?tab=${encodeURIComponent(targetTab)}` },
          });
          return;
        }
      }
      const n = new Notification(payload.title, {
        body: payload.body,
        icon: '/pwa-192x192.png',
        tag: payload.id,
      });
      n.onclick = () => {
        window.focus();
        handleIncomingNavigation(targetTab);
        n.close();
      };
    } catch {
      // Ignore browser notification exceptions in restricted iframes
    }
  }
}

export async function syncScheduledNotificationsWithDevice(
  items: ScheduledNotificationRecord[]
): Promise<void> {
  if (typeof window === 'undefined') return;

  const pending = items.filter((item) => item.status === 'Bekliyor');

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      reg?.active?.postMessage({
        type: 'SYNC_SCHEDULED',
        items: pending,
      });
    }
  } catch {
    // Ignore SW sync errors
  }

  if (Capacitor.isNativePlatform()) {
    try {
      await ensureAndroidNotificationChannel();
      const now = Date.now();
      const futurePayloads = pending
        .filter((item) => {
          const ts = Date.parse(item.scheduledForIso);
          return Number.isFinite(ts) && ts > now;
        })
        .map((item) => ({
          id: hashIdToInt(item.id),
          title: item.title,
          body: item.detail,
          largeBody: item.detail,
          channelId: 'sihli-genel',
          smallIcon: 'pwa_badge_96x96',
          iconColor: '#981F35',
          autoCancel: true,
          schedule: { at: new Date(item.scheduledForIso), allowWhileIdle: true },
          extra: { targetTab: item.targetTab },
        }));

      if (futurePayloads.length > 0) {
        await LocalNotifications.schedule({ notifications: futurePayloads });
      }
    } catch {
      // Ignore outside native APK
    }
  }
}

export async function cancelNativeScheduledNotification(id: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.cancel({
      notifications: [{ id: hashIdToInt(id) }],
    });
  } catch {
    // Ignore outside native APK
  }
}
