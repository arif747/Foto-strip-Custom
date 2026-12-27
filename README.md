# Custom Foto Strip

Aplikasi desain **Foto Strip** & **Custom Mug** modern yang berjalan offline dan siap dikemas ke:
- **Android**: **APK** (install langsung) & **AAB** (Google Play Store) via Capacitor + GitHub Actions
- **Windows**: **Installer (.EXE NSIS)** & **Portabel Standalone (.EXE)** via Electron + GitHub Actions
- **Web / PWA**: Install langsung dari Chrome / Edge / Android

## Struktur Proyek Modular

```text
├── .github/workflows/
│   ├── build-android-aab-apk.yml   # Workflow build Android APK & AAB (Cloud)
│   └── build-windows-exe.yml       # Workflow build Windows EXE (Cloud)
├── electron/
│   └── main.cjs                    # Entry point desktop Windows (Electron)
├── public/                         # Ikon PWA, favicon, dan aset publik
├── src/
│   ├── app/
│   │   └── App.tsx                 # Shell aplikasi utama, state & print layer
│   ├── components/
│   │   ├── layout/                 # AppHeader, MobileBottomNav, ToastBanner
│   │   └── ui/                     # ConfirmModal & komponen UI umum
│   ├── features/
│   │   ├── strip/                  # Editor Foto Strip, preset, tipe & Canvas export
│   │   ├── mug/                    # Custom Mug, pratinjau 3D & export sublimasi
│   │   ├── print/                  # Tata Cetak 4R/A4 & mode Beda Tiap Strip
│   │   └── projects/               # Manajemen proyek lokal & ekspor/impor JSON
│   ├── shared/                     # Utilitas gambar, hook PWA & status offline
│   ├── styles/
│   │   └── index.css               # Tailwind v4, dual-theme & safe-area Android
│   └── main.tsx                    # Entry point Vite
├── capacitor.config.json           # Konfigurasi Capacitor Android (APK / AAB)
├── electron-builder.json           # Konfigurasi Electron Builder (EXE)
└── vite.config.ts                  # Konfigurasi build Vite (base: './') & PWA
```

## Build Android (APK & AAB)

### Cara Cloud (GitHub Actions — Disarankan)
1. Push proyek ini ke repositori GitHub.
2. Buka tab **Actions** → pilih **Android APK & AAB Packaging — Cloud Build Edition**.
3. Klik **Run workflow** (pilih APK, AAB, atau keduanya).
4. Setelah selesai, unduh artifact **`ANDROID-AAB-APK-PACKAGE`**.

### Cara Lokal (Android Studio / Gradle)
```bash
npm install
npm run build
npx cap add android        # cukup sekali di awal
npm run android:sync       # sinkronisasi dist/ ke proyek Android
npm run android:apk        # hasil: android/app/build/outputs/apk/debug/app-debug.apk
npm run android:aab        # hasil: android/app/build/outputs/bundle/release/app-release.aab
```

## Build Windows (EXE)

1. Push proyek ini ke repositori GitHub.
2. Buka tab **Actions** → pilih **Windows EXE Packaging Engine — Cloud Build Edition**.
3. Klik **Run workflow** dan pilih opsi Installer / Portabel.
4. Setelah selesai, unduh artifact **`WINDOWS-EXE-PACKAGE`**.
