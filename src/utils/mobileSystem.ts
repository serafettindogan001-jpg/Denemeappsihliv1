import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';

const LIGHT_STATUS_BAR_COLOR = '#F7F7F5';
const DARK_STATUS_BAR_COLOR = '#16181D';

/**
 * Synchronizes the system status bar (clock, Wi-Fi, signal & battery icons)
 * with high-contrast opposite icon colors:
 * - Light theme: #F7F7F5 bar with Style.Light (crisp dark/black clock & battery)
 * - Dark theme:  #16181D bar with Style.Dark  (crisp white clock & battery)
 * Keeps overlaysWebView = false so the WebView never hides under system bars.
 */
export function syncSystemStatusBar(isDark: boolean): void {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  root.classList.toggle('dark', isDark);
  root.style.colorScheme = isDark ? 'dark' : 'light';

  const systemBarColor = isDark ? DARK_STATUS_BAR_COLOR : LIGHT_STATUS_BAR_COLOR;

  const themeMetas = document.querySelectorAll('meta[name="theme-color"]');
  if (themeMetas.length > 0) {
    themeMetas.forEach((meta) => {
      meta.setAttribute('content', systemBarColor);
    });
  } else {
    const meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    meta.setAttribute('content', systemBarColor);
    document.head.appendChild(meta);
  }

  const appleMeta = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (appleMeta) {
    appleMeta.setAttribute('content', isDark ? 'black' : 'default');
  }

  if (Capacitor.isNativePlatform()) {
    void (async () => {
      try {
        await StatusBar.setOverlaysWebView({ overlay: false });
        await StatusBar.show();
        await StatusBar.setBackgroundColor({ color: systemBarColor });
        await StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light });
      } catch {
        // Ignore on unsupported webviews
      }
    })();
  }
}

/**
 * Ensures Android StatusBar stays visible and properly contrasted right after
 * SplashScreen dismissal, app resume, and window focus changes.
 */
export function initNativeSystemBars(getIsDark: () => boolean): () => void {
  if (typeof window === 'undefined' || !Capacitor.isNativePlatform()) {
    return () => undefined;
  }

  const apply = () => {
    syncSystemStatusBar(getIsDark());
  };

  SplashScreen.hide({ fadeOutDuration: 0 }).catch(() => undefined);
  apply();

  const t1 = window.setTimeout(apply, 250);
  const t2 = window.setTimeout(apply, 900);
  const t3 = window.setTimeout(apply, 1800);

  const onResume = () => apply();
  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      apply();
    }
  };

  document.addEventListener('resume', onResume);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('focus', onResume);

  return () => {
    window.clearTimeout(t1);
    window.clearTimeout(t2);
    window.clearTimeout(t3);
    document.removeEventListener('resume', onResume);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('focus', onResume);
  };
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(userAgent));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}
