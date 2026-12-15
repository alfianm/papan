# Papan: desain aplikasi widget pengingat dan hafalan

Tanggal: 2026-12-16
Status: disetujui per bagian di percakapan, menunggu tinjauan spek tertulis

## 1. Tujuan

Papan adalah aplikasi Android untuk dipakai sendiri. Fungsi utamanya adalah satu widget di layar utama yang berperan seperti papan pengumuman pribadi: pengingat, hafalan, catatan, dan checklist harian. Isinya bisa diatur sendiri, widgetnya interaktif, dan informasinya terbaca jelas sekilas.

### Yang dinyatakan pengguna
- Prioritas Android, iOS boleh menyusul.
- Pemakaian utamanya sebagai widget di HP Android milik pengguna.
- Isi widget bisa diatur sendiri.
- Widget harus interaktif dan informasinya jelas.
- Isi versi pertama mencakup empat jenis: pengingat terjadwal, kartu hafalan, catatan/pengumuman, dan checklist harian.
- Bentuknya satu widget dengan tab.
- Hafalan mencakup Al-Quran bawaan dan dek kartu buatan sendiri.
- Pengingat muncul sebagai notifikasi sekaligus tampil di widget.
- Alat pengembangan di Mac harus hemat storage (sisa disk sekitar 36 GB, Xcode tidak terpasang).

### Asumsi (tidak dibantah pengguna)
- Pemakaian pribadi, bukan untuk banyak pengguna.
- Semua data disimpan di HP dan aplikasi berjalan offline, tanpa server.

### Kriteria berhasil
- Widget terpasang di layar utama dan menampilkan keempat tab.
- Tap di widget (ganti tab, centang checklist, buka kartu, Selesai/Tunda) tetap bekerja saat aplikasi ditutup paksa, dan responsnya terasa langsung.
- Pengingat memunculkan notifikasi pada jadwalnya, dan tombol di notifikasi memperbarui widget.
- Seluruh isi widget bisa diatur dari aplikasi.

## 2. Teknologi

| Kebutuhan | Pilihan |
|---|---|
| Framework | Expo SDK 58 (React Native 0.88), TypeScript strict, Expo Router |
| Widget | `react-native-android-widget` 0.26.x lewat config plugin |
| Data | `expo-sqlite` |
| Notifikasi | `expo-notifications` |
| Build | EAS Build di cloud: development build untuk pengembangan, APK untuk dipasang |
| Tes | `jest-expo` untuk logika inti |

Expo Go tidak bisa menampilkan widget, jadi pengembangan memakai development build. Build ulang hanya diperlukan saat dependensi native berubah. Perubahan JS dimuat langsung dari dev server.

Sesuai `AGENTS.md`, paket ditambahkan dengan `npx expo install` dan setiap API Expo dicek ke dokumentasi v58.

### Alternatif yang dipertimbangkan
- **`expo-widgets` (resmi, alpha):** mendukung iOS dan Android, tetapi masih alpha, dukungan Android baru ada di SDK 58, dan runtime widget tidak bisa memakai hooks, state aplikasi, atau kerja async. Dipantau sebagai jalur widget iOS di masa depan.
- **Widget Kotlin (Jetpack Glance) lewat config plugin sendiri:** paling responsif dan memakai komponen native asli, tetapi menambah kode Kotlin yang harus dirawat. Ini **cadangan** kalau uji coba Tahap 0 gagal.

### Keputusan yang bergantung pada Tahap 0
Dokumentasi `react-native-android-widget` tidak memastikan dua hal:
1. Apakah task handler untuk `clickAction` kustom berjalan saat aplikasi ditutup paksa.
2. Apakah task handler bisa membuka `expo-sqlite` dalam konteks headless.

Tahap 0 menguji kedua hal ini di HP sungguhan. Kalau (1) gagal atau respons tap terlalu lambat, widget pindah ke Jetpack Glance. Kalau (2) gagal, ringkasan widget disimpan di penyimpanan key-value terpisah (lihat 3.3).

## 3. Arsitektur

```
┌───────────────────────┐   aksi {tipe, data}    ┌──────────────────────┐
│ WIDGET                │ ─────────────────────▶ │ DATA (sumber utama)  │
│ menggambar dari       │                        │ SQLite                │
│ ringkasan             │ ◀───────────────────── │                      │
└───────────────────────┘   ringkasan baru (JSON)└──────────────────────┘
            ▲                                                ▲
            │ requestWidgetUpdate                            │
┌───────────────────────┐                                    │
│ APLIKASI + NOTIFIKASI │ ───────────────────────────────────┘
└───────────────────────┘
```

### 3.1 Unit dan batasnya

| Unit | Lokasi | Tugas | Bergantung pada |
|---|---|---|---|
| Data | `src/data/` | Skema, migrasi, dan fungsi baca/tulis per fitur (catatan, checklist, pengingat, kartu, Al-Quran, pengaturan) | `expo-sqlite` |
| Logika inti | `src/core/` | Fungsi murni: status checklist hari ini, kejadian pengingat berikutnya, urutan kartu, pembuatan ringkasan | tidak ada (bisa dites tanpa HP) |
| Ringkasan widget | `src/widget/snapshot.ts` | Menyusun `WidgetSnapshot` dari data, dan menyimpan/membacanya | Data, Logika inti |
| Aksi widget | `src/widget/actions.ts` | Menerapkan `WidgetAction` ke data lalu membuat ulang ringkasan | Data, Ringkasan |
| Tampilan widget | `src/widget/PapanWidget.tsx` | Menggambar ringkasan memakai primitive library, dengan satu komponen per tab | hanya `WidgetSnapshot` |
| Task handler | `src/widget/task-handler.ts` | Menghubungkan event library (`WIDGET_ADDED`, `WIDGET_UPDATE`, `WIDGET_RESIZED`, `WIDGET_CLICK`) ke Aksi dan Tampilan | Aksi, Tampilan |
| Notifikasi | `src/notifications/` | Kategori tombol Selesai/Tunda, penjadwalan ulang saat pengingat berubah, penanganan respons | Data, Aksi widget |
| Layar | `src/app/` | Lima tab Expo Router dan layar ubah/tambah | Data |

Tampilan widget hanya mengenal `WidgetSnapshot` dan tidak membaca database. Dengan begitu pergantian ke Jetpack Glance cukup menulis ulang Tampilan dan Task handler di Kotlin dengan bentuk ringkasan yang sama.

### 3.2 Kontrak ringkasan dan aksi

```ts
type TabId = 'pengingat' | 'hafalan' | 'catatan' | 'checklist';

type WidgetSnapshot = {
  version: 1;
  generatedAt: string;            // ISO, waktu lokal
  activeTab: TabId;
  tabs: TabId[];                  // urutan tab yang tampil
  theme: 'light' | 'dark';
  pengingat: {
    items: { id: string; title: string; time: string; overdue: boolean }[];
    snoozeMinutes: number;
  };
  hafalan: null | {
    source: 'quran' | 'deck';
    title: string;                // nama dek atau "Al-Mulk 1–30"
    position: string;             // "12/30"
    cardId: string;
    front: string;
    back: string;
    rtl: boolean;
    revealed: boolean;
  };
  catatan: null | { id: string; text: string; index: number; total: number };
  checklist: { items: { id: string; label: string; done: boolean }[] };
};

type WidgetAction =
  | { type: 'SWITCH_TAB'; tab: TabId }
  | { type: 'REMINDER_DONE'; id: string }
  | { type: 'REMINDER_SNOOZE'; id: string }
  | { type: 'CARD_REVEAL' }
  | { type: 'CARD_GRADE'; cardId: string; result: 'hafal' | 'ulang' }
  | { type: 'NOTE_NEXT' }
  | { type: 'NOTE_PREV' }
  | { type: 'CHECKLIST_TOGGLE'; id: string }
  | { type: 'OPEN_APP'; path: string };
```

Jumlah item yang ditampilkan per tab ditentukan oleh Tampilan berdasarkan ukuran widget. Ringkasan cukup memuat item secukupnya untuk ukuran terbesar (pengingat paling banyak 6, checklist paling banyak 10).

### 3.3 Data

Tabel SQLite:
- `settings(key, value)`: tab yang tampil, urutan tab, tab aktif, lama tunda, sumber hafalan aktif, indeks catatan yang sedang tampil.
- `notes(id, text, pinned, sort, created_at, updated_at)`
- `checklist_items(id, label, sort, active)`
- `checklist_done(item_id, date)`: satu baris per centang per tanggal lokal (`YYYY-MM-DD`). "Reset harian" didapat dengan membaca baris tanggal hari ini saja, tanpa proses latar belakang.
- `reminders(id, title, hour, minute, repeat, weekdays, date, enabled)`: `repeat` bernilai `once | daily | weekly`.
- `reminder_state(reminder_id, occurrence, status, snoozed_until)`: status kejadian hari ini (`done` atau `snoozed`).
- `decks(id, name, source)`, `cards(id, deck_id, front, back, sort)`
- `card_progress(card_id, status, last_seen)`: `status` bernilai `baru | ulang | hafal`.
- `quran_ayat(surah, ayat, arab, terjemah)` dan `quran_selection(surah, from_ayat, to_ayat)`

Ringkasan disimpan sebagai satu nilai JSON. Lokasinya ditentukan di Tahap 0: tabel `settings` kalau SQLite bisa dibuka dari handler headless, atau penyimpanan key-value terpisah kalau tidak bisa.

**Urutan kartu:** kartu `baru` dan `ulang` diputar lebih dulu. Kartu yang dijawab "Ulang" muncul lagi setelah paling banyak 3 kartu berikutnya. Kartu `hafal` baru muncul lagi setelah semua kartu non-hafal dalam sumber aktif sudah ditampilkan. Belum ada spaced repetition.

**Data Al-Quran:** teks Arab dan terjemahan Indonesia dibundel sebagai aset JSON (beberapa MB) dan dimuat ke `quran_ayat` saat aplikasi pertama dibuka. Sumbernya harus berlisensi yang mengizinkan penggunaan ini. Sumber dan lisensinya dicatat di proyek pada Tahap 4.

## 4. Widget

- Ukuran awal 4×2 sel dan bisa diubah ukurannya. Widget yang lebih besar menampilkan lebih banyak baris.
- Baris tab di atas dengan tanda tab aktif yang jelas. Tap ikon tab mengirim `SWITCH_TAB`.
- Huruf besar dan kontras tinggi. Warna mengikuti tema terang/gelap sistem.
- Tab kosong menampilkan ajakan ("Belum ada catatan, tap untuk menambah") yang membuka layar terkait di aplikasi.

| Tab | Isi | Interaksi |
|---|---|---|
| Pengingat | Pengingat hari ini yang paling dekat. Yang terlewat ditandai dan ditaruh paling atas | Selesai, Tunda (default 15 menit, bisa diatur) pada item teratas yang terlewat atau terdekat |
| Hafalan | Satu kartu dengan posisi "12/30". Teks Arab besar dengan arah kanan ke kiri | Lihat/Lihat arti, lalu Hafal atau Ulang |
| Catatan | Satu catatan tersemat dengan teks besar dan posisi "2/4" | ◀ ▶ untuk berpindah. Tap teks membuka catatan di aplikasi |
| Checklist | Item checklist hari ini dengan penghitung "2/5" | Tap baris untuk mencentang atau menghapus centang. Daftar bisa digulir |

**Pembaruan:**
- Widget diperbarui langsung setelah tap di widget, perubahan di aplikasi, atau tombol notifikasi.
- Pembaruan berkala dibatasi Android paling cepat 30 menit sekali (`updatePeriodMillis` = 1800000).
- Perubahan karena waktu berjalan bisa tertunda sampai 30 menit, misalnya checklist pergantian hari atau pengingat yang baru terlewat. Ini batasan platform yang diterima.

## 5. Aplikasi

Lima tab Expo Router:
1. **Widget:** pratinjau widget, pilihan tab yang tampil, urutan tab, tab pembuka, dan lama tunda.
2. **Pengingat:** daftar, tambah/ubah (judul, jam, pola ulang sekali/harian/mingguan dengan pilihan hari), dan sakelar aktif.
3. **Hafalan:** daftar dek, buat dek, tambah/ubah kartu, impor CSV (kolom `depan,belakang`, UTF-8), pilih sumber aktif, serta pilihan surah dan rentang ayat Al-Quran beserta progresnya.
4. **Catatan:** daftar, tulis/ubah, dan sematkan ke widget.
5. **Checklist:** atur item dan urutannya, serta status hari ini.

Setiap perubahan data dari aplikasi membuat ulang ringkasan lalu memanggil `requestWidgetUpdate`.

## 6. Notifikasi

- Memakai kategori `pengingat` dengan aksi `selesai` dan `tunda` (pengenal tanpa `:` atau `-`).
- Pengingat `once` memakai trigger tanggal, `daily` memakai trigger harian, dan `weekly` memakai satu trigger mingguan per hari yang dipilih.
- Jadwal disusun ulang setiap kali pengingat ditambah, diubah, dinonaktifkan, atau dihapus.
- `delivery` dibiarkan `bestEffort`, tanpa izin `SCHEDULE_EXACT_ALARM`/`USE_EXACT_ALARM`. Notifikasi bisa telat beberapa menit di sebagian merek HP, dan ini diterima.
- Tunda menjadwalkan notifikasi sekali jalan pada `sekarang + lama tunda` dan mencatat `snoozed_until`.
- Respons tombol notifikasi menjalankan `WidgetAction` yang sama dengan tombol di widget (`REMINDER_DONE`/`REMINDER_SNOOZE`).
- Izin notifikasi (Android 13+) diminta saat pengguna membuat pengingat pertama. Kalau ditolak, pengingat tetap tampil di widget, dan layar Pengingat menampilkan pemberitahuan cara mengaktifkan izin.
- Perilaku tombol notifikasi saat aplikasi ditutup paksa termasuk yang diuji di Tahap 0.

## 7. Penanganan kesalahan

- Kalau handler widget gagal membaca data, widget menggambar ringkasan terakhir yang tersimpan. Kalau ringkasan juga tidak ada, widget menampilkan "Buka Papan untuk memuat" yang membuka aplikasi.
- Ringkasan dengan `version` yang tidak dikenal diperlakukan sebagai tidak ada.
- Impor CSV menolak baris dengan kolom kosong, lalu menampilkan jumlah baris yang diimpor dan yang dilewati.
- Aksi untuk item yang sudah dihapus (misalnya `CHECKLIST_TOGGLE` dari widget lama) diabaikan, lalu ringkasan dibuat ulang.

## 8. Pengujian

**Tes otomatis** (`jest-expo`) untuk `src/core/`:
- Status checklist hari ini, termasuk pergantian tanggal.
- Kejadian pengingat berikutnya untuk pola sekali, harian, mingguan, dan tunda.
- Urutan kartu hafal/ulang.
- Pembuatan ringkasan, termasuk tab kosong.

Setiap tahap ditutup dengan `npx expo lint`, `npx tsc --noEmit`, dan tes otomatis yang lolos.

**Daftar uji manual di HP** untuk setiap tahap:
- Tap widget saat aplikasi ditutup paksa.
- Setelah HP di-restart.
- Tema gelap.
- Widget diubah ukurannya.
- Tombol notifikasi saat aplikasi tertutup (mulai Tahap 3).

## 9. Tahapan

0. **Uji coba.**
   - Ganti folder menjadi `papan`, dengan nama Papan dan ID `id.papan.app` (bisa diganti sebelum build pertama).
   - Pengguna login EAS (`npx eas-cli@latest login`).
   - Buat development build berisi widget dua tab, satu checkbox yang tersimpan di SQLite, dan satu notifikasi Selesai/Tunda.
   - Uji di HP dengan aplikasi ditutup paksa.
   - Keluaran: keputusan tetap `react-native-android-widget` atau pindah ke Jetpack Glance, plus lokasi penyimpanan ringkasan. Kode uji coba dibuang atau ditulis ulang di Tahap 1.
1. **Kerangka:** skema data, ringkasan, aksi, widget dengan empat tab (tab selain Catatan masih kosong), lima tab aplikasi, dan fitur Catatan lengkap.
2. **Checklist.**
3. **Pengingat dan notifikasi.**
4. **Hafalan:** dek sendiri, impor CSV, dan data Al-Quran beserta sumber dan lisensinya.

## 10. Di luar versi pertama

- Backup dan sinkron. Data hilang kalau aplikasi di-uninstall atau pindah HP. Ekspor/impor file backup menjadi kandidat fitur berikutnya.
- Widget iOS (kandidat: `expo-widgets` setelah stabil).
- Spaced repetition untuk hafalan.
- Alarm penuh layar.
- Lebih dari satu widget dengan isi berbeda.
