const CACHE_NAME = 'sihli-dernek-v2';
const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/pwa-badge-96x96.png',
  '/apple-touch-icon.png',
  '/splash-logo-1024x1024.png',
  '/icon.svg',
];

const IDB_NAME = 'sihli-notifications-db';
const IDB_STORE = 'scheduled';
let swScheduleTimer = null;

function openScheduledDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readScheduledItems() {
  try {
    const db = await openScheduledDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

async function saveScheduledItems(items) {
  try {
    const db = await openScheduledDb();
    await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.clear();
      (items || []).forEach((item) => {
        if (item && item.id) store.put(item);
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch {
    // Ignore IDB failures
  }
}

async function checkDueScheduledInWorker() {
  const items = await readScheduledItems();
  if (!items.length) return;
  const now = Date.now();
  let changed = false;
  const remaining = [];

  for (const item of items) {
    const targetMs = Date.parse(item.scheduledForIso || '');
    if (item.status === 'Bekliyor' && Number.isFinite(targetMs) && targetMs <= now) {
      changed = true;
      await self.registration.showNotification(item.title || 'Şıhlı Derneği', {
        body: item.detail || '',
        icon: '/pwa-192x192.png',
        badge: '/pwa-badge-96x96.png',
        tag: `sihli-sched-${item.id}`,
        renotify: true,
        vibrate: [200, 100, 200],
        data: { targetTab: item.targetTab || 'announcements', url: '/' },
      });
    } else if (item.status === 'Bekliyor') {
      remaining.push(item);
    }
  }

  if (changed) {
    await saveScheduledItems(remaining);
  }
}

function armWorkerScheduler() {
  if (swScheduleTimer) {
    clearInterval(swScheduleTimer);
  }
  swScheduleTimer = setInterval(() => {
    checkDueScheduledInWorker();
  }, 15000);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS).catch(() => undefined))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
      .then(() => {
        armWorkerScheduler();
        return checkDueScheduledInWorker();
      })
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', clone));
          return res;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});

// Background / Closed-App Web Push handler (Lock Screen + Notification Bar)
self.addEventListener('push', (event) => {
  let payload = {
    title: 'Şıhlı Yardımlaşma ve Dayanışma Derneği',
    body: 'Yeni bir dernek duyurusu veya bildiriminiz var.',
    targetTab: 'announcements',
    tag: `sihli-push-${Date.now()}`,
  };

  try {
    if (event.data) {
      const parsed = event.data.json();
      payload = {
        title: parsed.title || payload.title,
        body: parsed.body || parsed.detail || payload.body,
        targetTab: parsed.targetTab || 'announcements',
        tag: parsed.tag || payload.tag,
      };
    }
  } catch {
    if (event.data) {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-badge-96x96.png',
      tag: payload.tag,
      renotify: true,
      vibrate: [200, 100, 200],
      data: { targetTab: payload.targetTab, url: '/' },
    })
  );
});

self.addEventListener('sync', (event) => {
  if (event.tag === 'sihli-check-scheduled') {
    event.waitUntil(checkDueScheduledInWorker());
  }
});

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'sihli-scheduled-notifications') {
    event.waitUntil(checkDueScheduledInWorker());
  }
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'SHOW_NOTIFICATION') {
    event.waitUntil(
      self.registration.showNotification(data.title || 'Şıhlı Derneği', {
        body: data.body || '',
        icon: '/pwa-192x192.png',
        badge: '/pwa-badge-96x96.png',
        tag: data.tag || `sihli-${Date.now()}`,
        renotify: true,
        vibrate: [200, 100, 200],
        data: { targetTab: data.targetTab || 'home', url: '/' },
      })
    );
  } else if (data.type === 'SYNC_SCHEDULED') {
    event.waitUntil(
      saveScheduledItems(Array.isArray(data.items) ? data.items : []).then(() => {
        armWorkerScheduler();
        return checkDueScheduledInWorker();
      })
    );
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetTab = (event.notification.data && event.notification.data.targetTab) || 'home';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientsList) => {
      for (const client of clientsList) {
        if ('focus' in client) {
          client.focus();
          client.postMessage({ type: 'NAVIGATE_TAB', targetTab });
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(`/?tab=${encodeURIComponent(targetTab)}`);
      }
    })
  );
});
