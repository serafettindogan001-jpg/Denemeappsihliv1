# Şıhlı Yardımlaşma ve Dayanışma Derneği — Sıfırdan Android APK Kurulumu

Bu proje tek adımlı kurulum dosyaları veya GitHub Actions ile doğrudan **Android APK** paketine dönüştürülecek şekilde sıfırdan hazırlanmıştır.

---

## 1. GitHub Üzerinden Otomatik APK Alma

Projeyi GitHub deponuza yüklediğinizde `.github/workflows/build-apk.yml` otomatik olarak çalışır (veya **Actions → Sihli Dernegi - Android APK Kurulumu → Run workflow** ile manuel başlatılır). İşlem tamamlandığında **Artifacts** bölümünden `sihli-dernegi-apk` (`app-debug.apk`) dosyasını telefonunuza indirebilirsiniz.

---

## 2. Bilgisayarda Tek Adımda APK Alma

Bilgisayarınızda **Node.js (v20+)**, **Java JDK 17** ve **Android SDK (API 34)** kuruluysa ana dizindeki kurulum dosyasını çalıştırmanız yeterlidir:

- **Windows:** `kurulum-apk.bat` dosyasına çift tıklayın.
- **macOS / Linux:** Terminalde çalıştırın:
  ```bash
  chmod +x kurulum-apk.sh && ./kurulum-apk.sh
  ```

### Kurulum Akışı Neleri Yapar?
1. Sabitlenmiş Capacitor 6 Android eklentilerini (`StatusBar`, `SplashScreen`, `LocalNotifications`, `PushNotifications`) ve proje paketlerini yükler.
2. Tüm görselleri ve uygulama kodunu `dist/` içine paketler.
3. Tam oturan dernek logosunu ve tüm uygulama görsellerini (`src/assets/image/`) Android uygulama ikonu ve açılış ekranı boyutlarına dönüştürür.
4. `scripts/configure-android.mjs` ile tam ekran dışı görünümü (`windowFullscreen=false`, `setDecorFitsSystemWindows=true`) uygular; üst saat ve pil simgeleri aydınlık modda siyah, karanlık modda beyaz olarak net görünür, alt sistem tuşları serbest kalır.
5. `AndroidManifest.xml` içine kilit ekranı ve zamanlanmış bildirim izinlerini (`POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM`, `USE_EXACT_ALARM`, `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK`, `VIBRATE`) ekler.
6. `android/app/build/outputs/apk/debug/app-debug.apk` çıktısını üretir.
