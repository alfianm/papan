# Papan Tahap 0: Uji Coba Widget — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membuktikan di HP sungguhan apakah `react-native-android-widget` sanggup menangani tap widget dan tombol notifikasi saat aplikasi tertutup, dengan data di `expo-sqlite`. Hasilnya adalah keputusan tertulis: tetap memakai library ini atau pindah ke Jetpack Glance, dan di mana ringkasan widget disimpan.

**Architecture:**
- Proyek di-rename jadi `papan` dan dihubungkan ke EAS.
- Widget uji berisi dua tab, satu checkbox, dan teks diagnostik. Ketiganya membaca dan menulis satu baris JSON di SQLite lewat task handler.
- Notifikasi uji punya tombol Selesai/Tunda, ditangani task latar belakang yang mengubah data yang sama lalu meminta widget digambar ulang.
- Semua kode uji coba ada di `src/spike/` dan **akan dibuang** di Tahap 1.

**Tech Stack:** Expo SDK 58, `react-native-android-widget` 0.26.x, `expo-sqlite`, `expo-notifications`, `expo-task-manager`, `expo-dev-client`, EAS Build.

**Spec:** `docs/superpowers/specs/2026-12-16-papan-design.md` (bagian 2 "Keputusan yang bergantung pada Tahap 0" dan bagian 9 Tahap 0)

## Global Constraints

- Nama aplikasi `Papan`, slug `papan`, scheme `papan`, `android.package` dan `ios.bundleIdentifier` bernilai `id.papan.app`.
- Paket ditambahkan dengan `npx expo install <paket>`, jangan dengan `npm install`.
- Setiap API Expo/EAS dicek ke dokumentasi v58 (`https://docs.expo.dev/versions/v58.0.0/`) sebelum ditulis, dan API library widget dicek ke `https://sAleksovski.github.io/react-native-android-widget/docs`. Jangan menulis dari ingatan (aturan `AGENTS.md`).
- Folder `android/` dan `ios/` tidak dibuat atau disunting manual. Semua konfigurasi native lewat `app.json` dan config plugin.
- EAS CLI dijalankan dengan `npx eas-cli@latest <perintah>` dan tidak dipasang global.
- `updatePeriodMillis` widget bernilai `1800000`.
- Pengenal kategori dan aksi notifikasi tanpa `:` atau `-`: kategori `pengingat`, aksi `selesai` dan `tunda`.
- Tanpa izin `SCHEDULE_EXACT_ALARM`/`USE_EXACT_ALARM`.
- Langkah `eas login` dijalankan pengguna sendiri karena interaktif. Pelaksana berhenti dan meminta pengguna mengetik `! npx eas-cli@latest login`.
- Tahap ini tidak menambah tes otomatis karena kodenya dibuang. Verifikasinya adalah `tsc`, `expo lint`, `expo-doctor`, dan matriks uji di HP (Task 4).

## Review Focus

1. **Build development butuh Metro.** Di development build, handler headless memuat JS dari dev server. Kalau Metro mati, tap widget bisa gagal walaupun di build rilis berjalan. Pengujian saat aplikasi tertutup wajib dilakukan di **APK preview** yang membawa bundle sendiri (Task 4, baris M3–M8).
2. **Tiga cara aplikasi "tertutup" berbeda perilakunya:** digeser dari layar recent apps, Force stop di Pengaturan, dan HP di-restart. Ketiganya diuji terpisah (M3, M4, M6).
3. **Tap beruntun.** Checkbox yang ditap 5 kali dengan cepat harus berakhir pada status yang konsisten (tercentang), dan penghitung tap harus bertambah 5 tanpa ada tulisan yang saling menimpa (M5).
4. **Pembatasan baterai bawaan merek HP** (Xiaomi, Oppo, Vivo, Samsung) bisa mematikan proses latar belakang. Merek, model, versi Android, dan status optimasi baterai dicatat di hasil, lalu M4 diulang setelah optimasi baterai untuk Papan dimatikan kalau gagal (M9).
5. **Izin notifikasi ditolak** di Android 13+. Menjadwalkan notifikasi uji tidak boleh membuat aplikasi crash, dan layar harus menampilkan status izin (M10).

---

### Task 1: Ganti identitas proyek menjadi Papan

**Files:**
- Rename folder: `/Users/fahrin/projects/app-mobile` menjadi `/Users/fahrin/projects/papan`
- Modify: `app.json` (`name`, `slug`, `scheme`, `ios.bundleIdentifier`, `android.package`)
- Modify: `package.json` (`name`)

**Interfaces:**
- Produces: proyek di `/Users/fahrin/projects/papan` yang dipakai semua task berikutnya.

- [ ] **Step 1:** Pastikan tidak ada proses `expo start` yang berjalan (`pgrep -fl "expo start"` kosong), lalu `mv /Users/fahrin/projects/app-mobile /Users/fahrin/projects/papan && cd /Users/fahrin/projects/papan`. Folder kerja sesi ikut berubah. Semua perintah berikutnya memakai path absolut `/Users/fahrin/projects/papan`.
- [ ] **Step 2:** Di `app.json` set `name: "Papan"`, `slug: "papan"`, `scheme: "papan"`, `ios.bundleIdentifier: "id.papan.app"`, `android.package: "id.papan.app"`. Di `package.json` set `name: "papan"`.
- [ ] **Step 3:** Verifikasi dengan `npx expo-doctor`. Harapannya: `20/20 checks passed` (atau semua cek lolos). Lalu `npx tsc --noEmit`. Harapannya: tanpa error.
- [ ] **Step 4:** Commit:

```bash
git add app.json package.json
git commit -m "chore: ganti identitas proyek menjadi Papan (id.papan.app)"
```

### Task 2: Hubungkan ke EAS dan siapkan profil build

**Files:**
- Create: `eas.json`
- Modify: `app.json` (`extra.eas.projectId` dan `owner` diisi otomatis oleh `eas init`)
- Modify: `package.json` (dependensi `expo-dev-client`)

**Interfaces:**
- Consumes: proyek dari Task 1.
- Produces: profil build `development` dan `preview` yang dipakai Task 4.

- [ ] **Step 1:** Minta pengguna mengetik `! npx eas-cli@latest login`, lalu tunggu konfirmasi. Verifikasi dengan `npx eas-cli@latest whoami`, yang harus mencetak nama akun.
- [ ] **Step 2:** Jalankan `npx eas-cli@latest init`. Harapannya: `app.json` berisi `extra.eas.projectId`.
- [ ] **Step 3:** Jalankan `npx expo install expo-dev-client`.
- [ ] **Step 4:** Buat `eas.json` dengan dua profil:
  - `development`: `developmentClient: true`, `distribution: "internal"`, `android.buildType: "apk"`.
  - `preview`: `distribution: "internal"`, `android.buildType: "apk"`.

  Cek skema terbaru di dokumentasi `eas.json`.
- [ ] **Step 5:** Verifikasi dengan `npx expo-doctor`. Semua cek harus lolos.
- [ ] **Step 6:** Commit:

```bash
git add eas.json app.json package.json package-lock.json
git commit -m "chore: konfigurasi EAS dengan profil development dan preview"
```

### Task 3: Widget dan notifikasi uji

**Files:**
- Create: `index.ts` (entry point baru)
- Create: `src/spike/store.ts`
- Create: `src/spike/SpikeWidget.tsx`
- Create: `src/spike/widget-task-handler.ts`
- Create: `src/spike/notifications.tsx`
- Modify: `package.json` (`main` menjadi `index.ts`)
- Modify: `app.json` (plugin `react-native-android-widget` dan `expo-notifications`)
- Modify: `src/app/index.tsx` (layar uji)

**Interfaces:**
- Consumes: proyek dari Task 2.
- Produces (khusus Tahap 0, dibuang di Tahap 1):
  - `type SpikeState = { tab: 'a' | 'b'; checked: boolean; taps: number; lastSource: 'widget' | 'notifikasi' | 'aplikasi'; lastAt: string; lastMs: number; error: string | null }`
  - `store.ts`:
    - `readState(): Promise<SpikeState>`
    - `writeState(next: SpikeState): Promise<void>`
    - `applyAction(action: 'SWITCH_TAB_A' | 'SWITCH_TAB_B' | 'TOGGLE' | 'NOTIF_SELESAI' | 'NOTIF_TUNDA', source: SpikeState['lastSource']): Promise<SpikeState>`
  - `SpikeWidget(props: { state: SpikeState }): JSX.Element`
  - `widgetTaskHandler(props: WidgetTaskHandlerProps): Promise<void>`
  - `notifications.tsx`:
    - `setupNotificationCategory(): Promise<void>`
    - `scheduleTestNotification(seconds: number): Promise<'terjadwal' | 'izin-ditolak'>`
    - konstanta `BACKGROUND_NOTIFICATION_TASK = 'papan-notif-bg'`

- [ ] **Step 1:** Pasang paket: `npx expo install react-native-android-widget expo-sqlite expo-notifications expo-task-manager`.
- [ ] **Step 2:** Tambahkan plugin di `app.json`:
  - `expo-notifications` tanpa opsi exact alarm.
  - `react-native-android-widget` dengan `widgets: [{ name: "PapanSpike", label: "Papan (uji)", description: "Widget uji coba Papan", minWidth: "250dp", minHeight: "110dp", targetCellWidth: 4, targetCellHeight: 2, previewImage: "./assets/images/icon.png", updatePeriodMillis: 1800000 }]`.

  Cocokkan nama field dengan halaman `register-widget-expo` di dokumentasi library.
- [ ] **Step 3:** Tulis `src/spike/store.ts`:
  - Database `papan-spike.db` dengan tabel `kv(key TEXT PRIMARY KEY, value TEXT)`, dan `SpikeState` disimpan sebagai JSON di key `state`.
  - Nilai awal: `{ tab: 'a', checked: false, taps: 0, lastSource: 'aplikasi', lastAt: '', lastMs: 0, error: null }`.
  - `applyAction` mencatat waktu mulai, membaca state, menerapkan aksi, lalu menyimpan `lastSource`, `lastAt` (jam lokal `HH:mm:ss`), dan `lastMs` (durasi baca, olah, dan tulis). `TOGGLE` dan `NOTIF_SELESAI` membalik `checked` dan menambah `taps`. `NOTIF_TUNDA` hanya menambah `taps`.
  - Baca dan tulis diserialkan lewat satu antrean promise per proses supaya tap beruntun tidak saling menimpa.
  - Kalau SQLite gagal dibuka, kembalikan state awal dengan `error` berisi pesan galat. Ini merupakan salah satu hasil yang sedang diukur.
- [ ] **Step 4:** Tulis `src/spike/SpikeWidget.tsx` dengan primitive `FlexWidget` dan `TextWidget`:
  - Baris tab `A` dan `B`, dengan tab aktif bergaris bawah tebal. `clickAction` bernilai `SWITCH_TAB_A` atau `SWITCH_TAB_B`.
  - Isi tab A: baris checkbox `☑`/`☐ Item uji` dengan `clickAction="TOGGLE"`. Isi tab B: teks "Tab B".
  - Baris diagnostik: `taps: N · <lastSource> <lastAt> · <lastMs> ms`, ditambah teks merah `error` kalau ada.
- [ ] **Step 5:** Tulis `src/spike/widget-task-handler.ts`:
  - `WIDGET_ADDED`, `WIDGET_UPDATE`, dan `WIDGET_RESIZED` menjalankan `readState()` lalu merender widget.
  - `WIDGET_CLICK` menjalankan `applyAction(props.clickAction, 'widget')` lalu merender widget. `clickAction` bertipe `string | undefined`. Nilai yang tidak dikenal diabaikan, dan widget cukup dirender ulang dari `readState()`.
  - `WIDGET_DELETED` tidak melakukan apa-apa.
- [ ] **Step 6:** Tulis `src/spike/notifications.tsx`:
  - `setupNotificationCategory` mendaftarkan kategori `pengingat` dengan aksi `selesai` ("Selesai") dan `tunda` ("Tunda"), keduanya tanpa membuka aplikasi (`opensAppToForeground: false`).
  - Task `BACKGROUND_NOTIFICATION_TASK` didefinisikan dengan `TaskManager.defineTask` dan didaftarkan lewat `Notifications.registerTaskAsync`. Saat menerima aksi `selesai`/`tunda`, task menjalankan `applyAction('NOTIF_SELESAI' | 'NOTIF_TUNDA', 'notifikasi')` lalu `requestWidgetUpdate({ widgetName: 'PapanSpike', renderWidget: () => <SpikeWidget state={next} /> })`, dengan `next` adalah nilai kembalian `applyAction`. Karena memuat JSX, file ini bernama `notifications.tsx`.
  - `scheduleTestNotification` meminta izin terlebih dahulu. Kalau izin ditolak, fungsi mengembalikan `'izin-ditolak'` tanpa melempar galat.

  Cek dokumentasi v58 untuk cara menangani aksi notifikasi di latar belakang. Kalau caranya berbeda dari `registerTaskAsync`, ikuti dokumentasi dan catat perbedaannya di pesan commit.
- [ ] **Step 7:** Buat `index.ts` sebagai entry point dan ubah `main` di `package.json` menjadi `index.ts`. File ini mendefinisikan task notifikasi di tingkat modul, menjalankan `registerWidgetTaskHandler(widgetTaskHandler)`, lalu memuat `expo-router/entry`. Ikuti urutan registrasi yang direkomendasikan dokumentasi library untuk proyek Expo Router.
- [ ] **Step 8:** Ganti isi `src/app/index.tsx` menjadi layar uji yang menampilkan:
  - state saat ini (dibaca ulang setiap kali layar mendapat fokus)
  - status izin notifikasi
  - tombol "Jadwalkan notifikasi uji (30 detik)", yang menampilkan "Izin notifikasi ditolak" kalau fungsinya mengembalikan `'izin-ditolak'`
  - tombol "Centang dari aplikasi", yang menjalankan `applyAction('TOGGLE', 'aplikasi')` lalu `requestWidgetUpdate`

  `setupNotificationCategory()` dipanggil saat layar pertama kali dibuka.
- [ ] **Step 9:** Verifikasi tiga perintah berikut:
  - `npx tsc --noEmit` tanpa error
  - `npx expo lint` tanpa error
  - `npx expo-doctor` semua cek lolos
- [ ] **Step 10:** Commit:

```bash
git add index.ts package.json package-lock.json app.json src/spike src/app/index.tsx
git commit -m "spike: widget dua tab, checkbox SQLite, dan notifikasi Selesai/Tunda"
```

### Task 4: Build, uji di HP, dan tulis keputusan

**Files:**
- Create: `docs/superpowers/spikes/2026-12-16-tahap0-hasil.md`

**Interfaces:**
- Consumes: profil build dari Task 2 dan kode uji dari Task 3.
- Produces: dokumen hasil yang menjadi dasar rencana Tahap 1, berisi keputusan library widget dan lokasi ringkasan.

- [ ] **Step 1:** Jalankan `npx eas-cli@latest build --profile development --platform android` dan kirim tautan instalasinya ke pengguna. Harapannya: build berstatus `finished`. Antrean build gratis EAS bisa makan 20–60 menit per build.
- [ ] **Step 2:** Pengguna memasang APK development, menjalankan `npx expo start --dev-client` di Mac, dan menambahkan widget "Papan (uji)". Jalankan M1. Kalau ada bug di kode JS, perbaiki lewat Metro tanpa build ulang sampai M1 lolos, lalu jalankan M2.
- [ ] **Step 3:** Baru setelah M1 lolos, jalankan `npx eas-cli@latest build --profile preview --platform android` dan kirim tautannya. Pengguna memasang APK preview (menggantikan APK development), lalu menjalankan M3–M10.

Pengguna menjalankan matriks berikut. Kirim matriks ini kepada pengguna dan catat hasil tiap baris (berhasil/gagal, angka `ms` yang tampil di widget, dan kesan jeda tap sampai widget berubah):

| # | Build | Kondisi | Aksi | Lolos kalau |
|---|---|---|---|---|
| M1 | development, Metro hidup | aplikasi terbuka | tap tab B, tab A, checkbox | widget berubah, `lastSource` bernilai widget |
| M2 | development | Metro dimatikan, aplikasi digeser dari recent apps | tap checkbox | dicatat saja (diharapkan gagal; menjelaskan Review Focus 1) |
| M3 | preview | aplikasi digeser dari recent apps | tap tab dan checkbox | widget berubah dalam ±1 detik |
| M4 | preview | Force stop di Pengaturan > Aplikasi > Papan | tap tab dan checkbox | widget berubah |
| M5 | preview | aplikasi tertutup | tap checkbox 5× cepat | `taps` naik tepat 5 dan status akhir tercentang |
| M6 | preview | HP di-restart dan aplikasi belum dibuka | tap tab dan checkbox | widget berubah |
| M7 | preview | buka aplikasi, jadwalkan notifikasi, lalu geser aplikasi dari recent apps | tap **Selesai** di notifikasi | widget berubah dan `lastSource` bernilai notifikasi |
| M8 | preview | sama dengan M7, tetapi Force stop | tap **Tunda** | `taps` di widget bertambah |
| M9 | preview | hanya kalau M4/M6/M8 gagal: optimasi baterai untuk Papan dimatikan | ulangi baris yang gagal | dicatat |
| M10 | preview | izin notifikasi ditolak di Pengaturan | tekan tombol jadwalkan | aplikasi tidak crash dan menampilkan "Izin notifikasi ditolak" |

- [ ] **Step 4:** Tulis `docs/superpowers/spikes/2026-12-16-tahap0-hasil.md` berisi:
  - merek, model, dan versi Android HP, serta status optimasi baterai
  - tabel M1–M10 dengan hasilnya
  - nilai `error` kalau SQLite gagal di handler
  - dua keputusan:
    1. **Library widget:** tetap `react-native-android-widget` kalau M3, M4, M5, dan M6 lolos dengan jeda tap yang terasa langsung. Kalau tidak, pindah ke Jetpack Glance.
    2. **Lokasi ringkasan:** SQLite (tabel `settings`) kalau `error` tidak pernah muncul di M3–M8. Kalau muncul, pakai penyimpanan key-value terpisah, yang dipilih di rencana Tahap 1.
  - catatan untuk notifikasi: kalau M7 atau M8 gagal, tombol notifikasi diubah supaya membuka aplikasi (`opensAppToForeground: true`) di Tahap 3.
- [ ] **Step 5:** Commit:

```bash
git add docs/superpowers/spikes/2026-12-16-tahap0-hasil.md
git commit -m "docs: hasil uji coba Tahap 0 dan keputusan library widget"
```

- [ ] **Step 6:** Sampaikan keputusan kepada pengguna dan lanjutkan ke penyusunan rencana Tahap 1 berdasarkan dokumen hasil.
