import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const androidResDir = path.join(rootDir, 'android', 'app', 'src', 'main', 'res');
const manifestPath = path.join(rootDir, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
const mainActivityPath = path.join(
  rootDir,
  'android',
  'app',
  'src',
  'main',
  'java',
  'org',
  'sihli',
  'dernek',
  'MainActivity.java'
);

if (!fs.existsSync(path.join(rootDir, 'android'))) {
  console.error('Hata: android klasoru bulunamadi. Once "npx cap add android" calistirilmalidir.');
  process.exit(1);
}

// 1. Copy notification small icon badge into Android drawable resources
const badgeSrc = path.join(rootDir, 'src', 'assets', 'image', 'pwa-badge-96x96.png');
const drawableDir = path.join(androidResDir, 'drawable');
fs.mkdirSync(drawableDir, { recursive: true });
if (fs.existsSync(badgeSrc)) {
  fs.copyFileSync(badgeSrc, path.join(drawableDir, 'pwa_badge_96x96.png'));
}

// 2. Ensure adaptive launcher icon background always resolves (prevents mipmap/ic_launcher_background not found)
const valuesDir = path.join(androidResDir, 'values');
fs.mkdirSync(valuesDir, { recursive: true });
fs.writeFileSync(
  path.join(valuesDir, 'ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#FFFFFF</color>\n</resources>\n`
);

const mipmapHasBackgroundPng = [
  'mipmap-mdpi',
  'mipmap-hdpi',
  'mipmap-xhdpi',
  'mipmap-xxhdpi',
  'mipmap-xxxhdpi',
].some((density) => fs.existsSync(path.join(androidResDir, density, 'ic_launcher_background.png')));

const anyDpiDir = path.join(androidResDir, 'mipmap-anydpi-v26');
if (!mipmapHasBackgroundPng && fs.existsSync(anyDpiDir)) {
  for (const xmlName of ['ic_launcher.xml', 'ic_launcher_round.xml']) {
    const xmlPath = path.join(anyDpiDir, xmlName);
    if (fs.existsSync(xmlPath)) {
      const updated = fs
        .readFileSync(xmlPath, 'utf8')
        .replace(/@mipmap\/ic_launcher_background/g, '@color/ic_launcher_background');
      fs.writeFileSync(xmlPath, updated);
    }
  }
}

// 3. Remove stale values-v35 if present (Capacitor 6 uses compileSdkVersion = 34)
const valuesV35Dir = path.join(androidResDir, 'values-v35');
if (fs.existsSync(valuesV35Dir)) {
  fs.rmSync(valuesV35Dir, { recursive: true, force: true });
}

// 4. Write compatible non-fullscreen Android themes (API 22 - API 34)
// NOTE: Use windowSplashScreenAnimatedIcon + postSplashScreenTheme on Theme.SplashScreen
// and avoid android:background bitmap inheritance across child views.
const valuesV23Dir = path.join(androidResDir, 'values-v23');
const valuesV27Dir = path.join(androidResDir, 'values-v27');
const valuesV29Dir = path.join(androidResDir, 'values-v29');

for (const dir of [valuesDir, valuesV23Dir, valuesV27Dir, valuesV29Dir]) {
  fs.mkdirSync(dir, { recursive: true });
}

const baseStylesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.Light.DarkActionBar">
        <item name="colorPrimary">#981F35</item>
        <item name="colorPrimaryDark">#681525</item>
        <item name="colorAccent">#981F35</item>
    </style>

    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.Light.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowFullscreen">false</item>
        <item name="android:windowTranslucentStatus">false</item>
        <item name="android:windowTranslucentNavigation">false</item>
        <item name="android:windowDrawsSystemBarBackgrounds">true</item>
        <item name="android:statusBarColor">#F7F7F5</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
        <item name="android:background">@null</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">#F7F7F5</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
        <item name="android:windowBackground">#F7F7F5</item>
        <item name="android:windowFullscreen">false</item>
        <item name="android:windowDrawsSystemBarBackgrounds">true</item>
        <item name="android:statusBarColor">#F7F7F5</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
    </style>
</resources>
`;

const v23StylesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.Light.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowFullscreen">false</item>
        <item name="android:windowTranslucentStatus">false</item>
        <item name="android:windowTranslucentNavigation">false</item>
        <item name="android:windowDrawsSystemBarBackgrounds">true</item>
        <item name="android:statusBarColor">#F7F7F5</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:background">@null</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">#F7F7F5</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
        <item name="android:windowBackground">#F7F7F5</item>
        <item name="android:windowFullscreen">false</item>
        <item name="android:windowDrawsSystemBarBackgrounds">true</item>
        <item name="android:statusBarColor">#F7F7F5</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
        <item name="android:windowLightStatusBar">true</item>
    </style>
</resources>
`;

const v27StylesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.Light.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowFullscreen">false</item>
        <item name="android:windowTranslucentStatus">false</item>
        <item name="android:windowTranslucentNavigation">false</item>
        <item name="android:windowDrawsSystemBarBackgrounds">true</item>
        <item name="android:statusBarColor">#F7F7F5</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:windowLightNavigationBar">true</item>
        <item name="android:background">@null</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">#F7F7F5</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
        <item name="android:windowBackground">#F7F7F5</item>
        <item name="android:windowFullscreen">false</item>
        <item name="android:windowDrawsSystemBarBackgrounds">true</item>
        <item name="android:statusBarColor">#F7F7F5</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:windowLightNavigationBar">true</item>
    </style>
</resources>
`;

const v29StylesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.Light.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowFullscreen">false</item>
        <item name="android:windowTranslucentStatus">false</item>
        <item name="android:windowTranslucentNavigation">false</item>
        <item name="android:windowDrawsSystemBarBackgrounds">true</item>
        <item name="android:statusBarColor">#F7F7F5</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:windowLightNavigationBar">true</item>
        <item name="android:forceDarkAllowed">false</item>
        <item name="android:background">@null</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">#F7F7F5</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
        <item name="android:windowBackground">#F7F7F5</item>
        <item name="android:windowFullscreen">false</item>
        <item name="android:windowDrawsSystemBarBackgrounds">true</item>
        <item name="android:statusBarColor">#F7F7F5</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:windowLightNavigationBar">true</item>
        <item name="android:forceDarkAllowed">false</item>
    </style>
</resources>
`;

fs.writeFileSync(path.join(valuesDir, 'styles.xml'), baseStylesXml);
fs.writeFileSync(path.join(valuesV23Dir, 'styles.xml'), v23StylesXml);
fs.writeFileSync(path.join(valuesV27Dir, 'styles.xml'), v27StylesXml);
fs.writeFileSync(path.join(valuesV29Dir, 'styles.xml'), v29StylesXml);

// 5. Write null-safe MainActivity.java so non-fullscreen status bar, clock, battery & nav keys are always shown & contrasted
fs.mkdirSync(path.dirname(mainActivityPath), { recursive: true });
const mainActivityJava = `package org.sihli.dernek;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import androidx.core.graphics.ColorUtils;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        applyInitialSystemBars();
        enforceVisibleSystemBars();
    }

    @Override
    public void onResume() {
        super.onResume();
        enforceVisibleSystemBars();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enforceVisibleSystemBars();
        }
    }

    private void applyInitialSystemBars() {
        try {
            Window window = getWindow();
            if (window == null) {
                return;
            }
            window.clearFlags(
                WindowManager.LayoutParams.FLAG_FULLSCREEN
                    | WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS
                    | WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION
            );
            window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
            window.setStatusBarColor(Color.parseColor("#F7F7F5"));
            window.setNavigationBarColor(Color.parseColor("#FFFFFF"));
        } catch (Throwable ignored) {
        }
    }

    private void enforceVisibleSystemBars() {
        try {
            Window window = getWindow();
            if (window == null) {
                return;
            }
            window.clearFlags(
                WindowManager.LayoutParams.FLAG_FULLSCREEN
                    | WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS
                    | WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION
            );
            window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
            WindowCompat.setDecorFitsSystemWindows(window, true);

            View decorView = window.getDecorView();
            if (decorView == null) {
                return;
            }
            WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, decorView);
            if (controller != null) {
                controller.show(WindowInsetsCompat.Type.statusBars() | WindowInsetsCompat.Type.navigationBars());

                boolean isLightStatus = ColorUtils.calculateLuminance(window.getStatusBarColor()) > 0.45;
                boolean isLightNav = ColorUtils.calculateLuminance(window.getNavigationBarColor()) > 0.45;
                controller.setAppearanceLightStatusBars(isLightStatus);
                controller.setAppearanceLightNavigationBars(isLightNav);
            }
        } catch (Throwable ignored) {
        }
    }
}
`;
fs.writeFileSync(mainActivityPath, mainActivityJava);

// 6. Patch AndroidManifest.xml with safe notification / lock-screen permissions and adjustResize
// Note: Omit restricted USE_EXACT_ALARM (Android 14+ blocks non-calendar/alarm apps on many OEMs);
// LocalNotificationManager safely handles SCHEDULE_EXACT_ALARM with automatic fallback.
if (fs.existsSync(manifestPath)) {
  let manifestXml = fs.readFileSync(manifestPath, 'utf8');
  manifestXml = manifestXml.replace(/\s*<uses-permission android:name="android\.permission\.USE_EXACT_ALARM"\s*\/>/g, '');
  const permissions = [
    'android.permission.INTERNET',
    'android.permission.POST_NOTIFICATIONS',
    'android.permission.SCHEDULE_EXACT_ALARM',
    'android.permission.RECEIVE_BOOT_COMPLETED',
    'android.permission.WAKE_LOCK',
    'android.permission.VIBRATE',
  ];
  for (const permission of permissions) {
    if (!manifestXml.includes(permission)) {
      manifestXml = manifestXml.replace(
        '<application',
        `    <uses-permission android:name="${permission}" />\n    <application`
      );
    }
  }
  if (!manifestXml.includes('android:windowSoftInputMode')) {
    manifestXml = manifestXml.replace(
      'android:name=".MainActivity"',
      'android:name=".MainActivity"\n            android:windowSoftInputMode="adjustResize"'
    );
  }
  fs.writeFileSync(manifestPath, manifestXml);
}

console.log('Android gorunum (saat/pil/tuslar), launcher ikonu, MainActivity ve bildirim izinleri basariyla islendi.');
