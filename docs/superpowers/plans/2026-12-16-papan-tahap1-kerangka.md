# Papan Tahap 1 — Kerangka dan Catatan: Rencana Implementasi

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Kode uji coba diganti kerangka asli: skema SQLite lengkap, ringkasan dan aksi widget, widget empat tab (Catatan berisi, tab lain kosong), lima tab aplikasi, dan fitur Catatan lengkap.

**Architecture:** Logika murni di `src/core/` (dites jest). Baca/tulis SQLite di `src/data/`. `src/widget/` menyusun `WidgetSnapshot` dari data dan menerapkan `WidgetAction`. Tampilan widget hanya membaca snapshot. Layar Expo Router di `src/app/` memanggil data lalu `refreshWidget()`.

**Tech Stack:** Expo SDK 58, expo-router NativeTabs, expo-sqlite, react-native-android-widget 0.26.1, jest-expo.

**Spec:** `docs/superpowers/specs/2026-12-16-papan-design.md` (bagian 3, 4, 5, 7, 8, 9 butir 1). Hasil Tahap 0: `docs/superpowers/spikes/2026-12-16-tahap0-hasil.md`.

## Global Constraints

- Paket ditambah dengan `npx expo install`. API Expo dicek ke dokumentasi v58 atau definisi tipe di `node_modules`.
- Setiap file yang berisi komponen widget diawali `'use no memo';` (hasil Tahap 0).
- Ringkasan disimpan di tabel `settings` dengan key `snapshot` (keputusan Tahap 0).
- Widget: nama `Papan`, ukuran awal 4×2, `minWidth 250dp`, `minHeight 110dp`, `resizeMode horizontal|vertical`, `updatePeriodMillis 1800000`.
- Batas item di ringkasan: pengingat 6, checklist 10. Lama tunda default 15 menit.
- Teks antarmuka dalam bahasa Indonesia sehari-hari.
- Setiap task ditutup dengan `npx tsc --noEmit`, `npx expo lint`, dan `npx jest` yang lolos.

## Review Focus

1. **Catatan yang ditampilkan di widget dihapus atau dilepas sematannya dari aplikasi.** Indeks catatan harus dijepit ke rentang yang ada, dan widget tidak boleh menampilkan catatan yang sudah tidak ada. Dites di `buildSnapshot`.
2. **Semua tab disembunyikan, atau tab aktif disembunyikan.** Pengaturan harus menyisakan minimal satu tab, dan tab aktif jatuh ke tab pertama yang tampil. Dites di `buildSnapshot` dan dijaga di layar Widget.
3. **Handler widget gagal membaca database.** Widget menggambar ringkasan terakhir, atau "Buka Papan untuk memuat" kalau ringkasan tidak ada atau `version` tidak dikenal. Dites di `parseSnapshot`.
4. **Aksi dari widget lama** (misalnya `NOTE_NEXT` saat semua catatan sudah dihapus, atau `clickAction` tak dikenal) diabaikan, lalu ringkasan dibuat ulang tanpa crash. Dites di `parseAction`.
5. **Teks catatan panjang atau bermultibaris** tidak boleh merusak tata letak widget. Dibatasi dengan `maxLines` di Tampilan dan diperiksa di HP (Task 5 Step 3 butir 1, dengan satu catatan sepanjang beberapa paragraf).

---

### Task 1: Infrastruktur tes dan logika inti

**Files:**
- Modify: `package.json` (devDependency `jest-expo`, `jest`, `@types/jest`; script `"test": "jest"`; `"jest": { "preset": "jest-expo" }`)
- Create: `src/core/types.ts`, `src/core/snapshot.ts`, `src/core/actions.ts`, `src/core/date.ts`
- Test: `src/core/__tests__/snapshot.test.ts`, `src/core/__tests__/actions.test.ts`, `src/core/__tests__/date.test.ts`

**Interfaces:**
- Produces:
  - `types.ts`: `TabId`, `ALL_TABS: TabId[]` (`['pengingat','hafalan','catatan','checklist']`), `WidgetSnapshot` dan `WidgetAction` persis seperti spek 3.2, `Note = { id: string; text: string; pinned: boolean; sort: number; createdAt: string; updatedAt: string }`, `WidgetSettings = { tabs: TabId[]; activeTab: TabId; openTab: TabId; snoozeMinutes: number; noteIndex: number }`, `DEFAULT_SETTINGS` (`tabs: ALL_TABS`, `activeTab/openTab: 'catatan'`, `snoozeMinutes: 15`, `noteIndex: 0`).
  - `date.ts`: `localDate(d: Date): string` → `YYYY-MM-DD` waktu lokal; `localIso(d: Date): string` → ISO tanpa zona (`YYYY-MM-DDTHH:mm:ss`).
  - `snapshot.ts`: `buildSnapshot(input: { settings: WidgetSettings; pinnedNotes: Note[]; theme: 'light'|'dark'; now: Date }): WidgetSnapshot`; `parseSnapshot(raw: string | null): WidgetSnapshot | null`; `SNAPSHOT_VERSION = 1`.
  - `actions.ts`: `parseAction(clickAction: string | undefined, data: Record<string, unknown> | undefined): WidgetAction | null`; `stepIndex(index: number, total: number, dir: 1 | -1): number` (berputar).

- [ ] **Step 1:** Pasang `jest-expo`, `jest`, `@types/jest` sesuai halaman unit testing v58 (cek sintaks flag dev dependency di sana), tambah script dan preset.
- [ ] **Step 2: Tulis tes yang gagal**
  - `date.test.ts`: `localDate(new Date(2026, 0, 5, 23, 59))` → `'2026-01-05'`; `localIso(new Date(2026, 11, 16, 7, 3, 9))` → `'2026-12-16T07:03:09'`.
  - `snapshot.test.ts`:
    - tanpa catatan → `catatan === null`, `pengingat.items` kosong, `hafalan === null`, `checklist.items` kosong, `pengingat.snoozeMinutes === 15`, `version === 1`.
    - tiga catatan tersemat, `noteIndex: 1` → `catatan` = `{ id: catatan kedua dalam urutan masukan, index: 1, total: 3 }`.
    - `noteIndex: 5` dengan dua catatan → dijepit ke `index: 1`.
    - `tabs: ['checklist','catatan']`, `activeTab: 'hafalan'` → `activeTab === 'checklist'`, `tabs` mengikuti urutan itu.
    - `tabs: []` → `tabs` kembali ke `ALL_TABS`.
    - `parseSnapshot(null)`, `parseSnapshot('bukan json')`, `parseSnapshot('{"version":2}')` → `null`; `parseSnapshot(JSON.stringify(snap))` → objek yang sama.
  - `actions.test.ts`:
    - `parseAction('SWITCH_TAB', { tab: 'catatan' })` → `{ type: 'SWITCH_TAB', tab: 'catatan' }`; `parseAction('SWITCH_TAB', { tab: 'x' })` → `null`.
    - `parseAction('NOTE_NEXT', undefined)` → `{ type: 'NOTE_NEXT' }`; `parseAction('CHECKLIST_TOGGLE', { id: 'a' })` → `{ type: 'CHECKLIST_TOGGLE', id: 'a' }`; `parseAction('CHECKLIST_TOGGLE', {})` → `null`; `parseAction('APA', {})` → `null`; `parseAction(undefined, undefined)` → `null`.
    - `CARD_GRADE` wajib `cardId` dan `result` `hafal|ulang`; `REMINDER_DONE`/`REMINDER_SNOOZE` wajib `id`.
    - `parseAction('OPEN_APP', { path: '/' })` → `null`. `OPEN_APP` dan `OPEN_URI` ditangani native oleh library (`RNWidgetProvider.java:63-67`) dan tidak pernah sampai ke handler. Tipe `OPEN_APP` tetap ada di `WidgetAction` sebagai kontrak spek untuk kemungkinan pindah ke Glance.
    - `stepIndex(2, 3, 1)` → `0`; `stepIndex(0, 3, -1)` → `2`; `stepIndex(0, 0, 1)` → `0`.
- [ ] **Step 3:** `npx jest` → gagal karena modul belum ada.
- [ ] **Step 4:** Implementasi. `buildSnapshot` memakai `pinnedNotes` sesuai urutan yang diberikan. Pengurutan hanya dilakukan di `listPinnedNotes` (Task 2), dan tes memastikan urutan masukan dipertahankan. `generatedAt = localIso(now)`.
- [ ] **Step 5:** `npx jest` → semua lolos.
- [ ] **Step 6:** Commit `feat(core): tipe, ringkasan widget, parser aksi, dan tes`.

### Task 2: Lapisan data SQLite

**Files:**
- Create: `src/data/db.ts`, `src/data/settings.ts`, `src/data/notes.ts`

**Interfaces:**
- Consumes: `types.ts` dari Task 1.
- Produces:
  - `db.ts`: `getDb(): Promise<SQLiteDatabase>` (sekali buka per proses, `papan.db`, `PRAGMA journal_mode = WAL`, migrasi berdasarkan `PRAGMA user_version`); `serial<T>(job: () => Promise<T>): Promise<T>` (antrean tulis per proses seperti spike).
  - Migrasi versi 1 membuat semua tabel spek 3.3: `settings(key TEXT PRIMARY KEY, value TEXT NOT NULL)`, `notes(id TEXT PRIMARY KEY, text TEXT NOT NULL, pinned INTEGER NOT NULL DEFAULT 0, sort INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`, `checklist_items`, `checklist_done(item_id, date, PRIMARY KEY(item_id, date))`, `reminders`, `reminder_state(reminder_id, occurrence, status, snoozed_until, PRIMARY KEY(reminder_id, occurrence))`, `decks`, `cards`, `card_progress`, `quran_ayat(PRIMARY KEY(surah, ayat))`, `quran_selection`.
  - `settings.ts`: `getSetting(key: string): Promise<string | null>`, `setSetting(key: string, value: string): Promise<void>`, `getWidgetSettings(): Promise<WidgetSettings>` (gabung dengan `DEFAULT_SETTINGS`, nilai rusak diabaikan), `saveWidgetSettings(patch: Partial<WidgetSettings>): Promise<WidgetSettings>`.
  - `notes.ts`: `listNotes(): Promise<Note[]>` (tersemat dulu, lalu `updated_at` menurun), `listPinnedNotes(): Promise<Note[]>` (`sort`, lalu `updated_at` menurun), `getNote(id)`, `createNote(text: string, pinned: boolean): Promise<Note>`, `updateNote(id, patch: { text?: string; pinned?: boolean }): Promise<void>`, `deleteNote(id): Promise<void>`. ID memakai `Crypto.randomUUID()` dari `expo-crypto`.

- [ ] **Step 1:** `npx expo install expo-crypto`.
- [ ] **Step 2:** Implementasi tiga file. Data tidak dites otomatis (butuh SQLite native); diverifikasi lewat layar di Task 4 dan matriks HP di Task 5.
- [ ] **Step 3:** `npx tsc --noEmit && npx expo lint && npx jest` → lolos.
- [ ] **Step 4:** Commit `feat(data): skema SQLite v1, pengaturan widget, dan catatan`.

### Task 3: Widget empat tab

**Files:**
- Create: `src/widget/snapshot.ts`, `src/widget/actions.ts`, `src/widget/PapanWidget.tsx`, `src/widget/task-handler.tsx`, `src/widget/refresh.tsx`, `src/widget/colors.ts`
- Modify: `index.ts`, `app.json` (widget `PapanSpike` → `Papan`, label `Papan`, deskripsi `Pengingat, hafalan, catatan, dan checklist`)
- Delete: `src/spike/`

**Interfaces:**
- Consumes: Task 1 (`buildSnapshot`, `parseSnapshot`, `parseAction`, `stepIndex`), Task 2 (`getWidgetSettings`, `saveWidgetSettings`, `listPinnedNotes`, `getSetting`, `setSetting`).
- Produces:
  - `snapshot.ts`: `rebuildSnapshot(): Promise<WidgetSnapshot>` (baca data → `buildSnapshot` dengan tema dari `Appearance.getColorScheme()` → simpan JSON ke `settings.snapshot`); `loadLastSnapshot(): Promise<WidgetSnapshot | null>`.
  - `actions.ts`: `applyWidgetAction(action: WidgetAction): Promise<WidgetSnapshot>`. Tahap 1 menangani `SWITCH_TAB` (simpan `activeTab`), `NOTE_NEXT`/`NOTE_PREV` (`stepIndex` atas jumlah catatan tersemat). Aksi lain diabaikan. Selalu diakhiri `rebuildSnapshot()`.
  - `PapanWidget.tsx`: `PapanWidget({ snapshot, width, height }: { snapshot: WidgetSnapshot | null; width: number; height: number })`, satu komponen per tab. `snapshot === null` → teks "Buka Papan untuk memuat" dengan `clickAction="OPEN_APP"`.
  - `task-handler.tsx`: `widgetTaskHandler(props: WidgetTaskHandlerProps)`.
  - `refresh.tsx`: `refreshWidget(): Promise<void>` (rebuild lalu `requestWidgetUpdate({ widgetName: 'Papan', renderWidget: (info) => <PapanWidget …/> })`; error ditelan supaya layar tidak crash).

- [ ] **Step 1:** Tampilan widget:
  - Baris tab di atas: label pendek "Ingat", "Hafal", "Catat", "Cek". Tab aktif diberi garis bawah aksen 4px dan teks tebal. Tap mengirim `clickAction="SWITCH_TAB"` dengan `clickActionData={{ tab }}`.
  - Catatan: teks besar (`fontSize` 20, `maxLines` dihitung dari tinggi widget), posisi "2/4", tombol ◀ ▶ (`NOTE_PREV`/`NOTE_NEXT`). Tap teks memakai `clickAction="OPEN_URI"` dengan `clickActionData={{ uri: 'papan://catatan/<id>' }}`.
  - Tab kosong: kalimat ajakan dengan `OPEN_URI` ke layar terkait: "Belum ada catatan tersemat. Tap untuk menulis" → `papan://catatan`; "Pengingat hadir di versi berikutnya", "Hafalan hadir di versi berikutnya", dan "Checklist hadir di versi berikutnya" → `papan://`.
  - Warna dari `colors.ts` (`light`/`dark`) menurut `snapshot.theme`.
- [ ] **Step 2:** Task handler:
  - `WIDGET_ADDED`/`WIDGET_UPDATE`/`WIDGET_RESIZED` → `rebuildSnapshot()`.
  - `WIDGET_CLICK` → `parseAction`, lalu `applyWidgetAction` kalau valid, kalau tidak `rebuildSnapshot()`.
  - Kalau semua itu melempar error → coba `loadLastSnapshot()`. Kalau itu juga gagal atau kosong → `null` ("Buka Papan untuk memuat"). Ringkasan ada di SQLite yang sama, jadi kalau `getDb()` sendiri gagal, hasilnya selalu "Buka Papan untuk memuat". Ini konsekuensi keputusan Tahap 0 yang diterima.
  - `WIDGET_DELETED` → tidak menggambar.
- [ ] **Step 3:** `index.ts` mendaftarkan `widgetTaskHandler` dari `src/widget/task-handler`. Komentar urutan import diperbaiki: import ES diangkat, jadi pendaftaran tidak benar-benar jalan sebelum router. Itu aman karena keduanya hanya mendaftar. Hapus `src/spike/` dan pendaftaran task notifikasi spike; notifikasi kembali di Tahap 3.
- [ ] **Step 4:** `npx tsc --noEmit && npx expo lint && npx jest` → lolos.
- [ ] **Step 5:** Commit `feat(widget): widget Papan empat tab dari ringkasan`.
- [ ] **Step 6:** Mulai development build di latar belakang (`--profile development --no-wait`). Build dev yang terpasang di HP masih memuat widget `PapanSpike`, jadi perbaikan di Task 4/5 perlu build baru supaya bisa diiterasi lewat Metro.

### Task 4: Lima tab aplikasi dan fitur Catatan

**Files:**
- Modify: `src/components/app-tabs.tsx`, `src/app/_layout.tsx`, `app.json` (`web.output` → `single`)
- Create: `src/app/index.tsx` (Widget), `src/app/pengingat.tsx`, `src/app/hafalan.tsx`, `src/app/checklist.tsx`, `src/app/catatan/_layout.tsx`, `src/app/catatan/index.tsx`, `src/app/catatan/[id].tsx`, `src/components/screen.tsx`, `src/components/button.tsx`
- Delete: `src/app/explore.tsx`, template yang tidak dipakai (`animated-icon*`, `web-badge`, `hint-row`, `external-link`, `ui/collapsible`, `app-tabs.web.tsx`, `scripts/reset-project.js` beserta script-nya, ikon tab template). **`expo-symbols` tetap dipasang** karena ikon `md` di Android memerlukannya.

**Interfaces:**
- Consumes: Task 2 (data), Task 3 (`refreshWidget`, `PapanWidget`, `rebuildSnapshot`).

- [ ] **Step 1:** NativeTabs dengan lima trigger berurutan: `index` "Widget" (`md="widgets"`), `pengingat` "Pengingat" (`md="alarm"`), `hafalan` "Hafalan" (`md="menu_book"`), `catatan` "Catatan" (`md="sticky_note_2"`), `checklist` "Checklist" (`md="checklist"`). Konverter `md` memakai API `unstable_`. Kalau ikon tidak tampil di HP, ganti ke PNG lewat `src`, jangan didebug.
- [ ] **Step 2:** Layar Catatan:
  - `catatan/index.tsx`: daftar catatan (tersemat diberi tanda 📌), tombol "Tulis catatan", tap item membuka `catatan/[id]`.
  - `catatan/[id].tsx`: `id === 'baru'` membuat catatan baru. Ada `TextInput` multibaris, sakelar "Sematkan ke widget", tombol Simpan dan Hapus (dengan konfirmasi). Teks kosong tidak boleh disimpan.
  - Setiap simpan/hapus memanggil `refreshWidget()`.
  - Deep link `papan://catatan/<id>` dari widget membuka layar yang sama.
- [ ] **Step 3:** Layar Widget (`index.tsx`):
  - Pratinjau memakai `WidgetPreview` dengan ukuran 320×160 dari `rebuildSnapshot()`.
  - Daftar empat tab dengan sakelar tampil dan tombol ▲▼ untuk urutan. Minimal satu tab tetap tampil: sakelar terakhir dinonaktifkan.
  - Pilihan tab pembuka di antara tab yang tampil.
  - Lama tunda: pilihan 5, 10, 15, 30, atau 60 menit.
  - Setiap perubahan memanggil `saveWidgetSettings`, mengisi `activeTab = openTab`, lalu `refreshWidget()`.
- [ ] **Step 4:** Layar Pengingat, Hafalan, dan Checklist berisi satu kalimat "Segera hadir di versi berikutnya."
- [ ] **Step 5:** `npx tsc --noEmit && npx expo lint && npx jest && npx expo-doctor` → lolos.
- [ ] **Step 6:** Commit `feat(app): lima tab aplikasi dan fitur Catatan`.

### Task 5: Build dan uji di HP

- [ ] **Step 1:** Build preview: `npx eas-cli@latest build --profile preview --platform android --non-interactive --no-wait`, pantau sampai `FINISHED`. Widget berganti nama, jadi perlu build native baru.
- [ ] **Step 2:** Pengguna memasang APK, menghapus widget "Papan (uji)" yang lama, lalu menambah widget "Papan".
- [ ] **Step 3:** Daftar uji manual (spek 8):
  1. Tulis dua catatan tersemat, lalu ◀ ▶ di widget.
  2. Ganti tab di widget.
  3. Ulangi (1) dan (2) setelah aplikasi dipaksa berhenti, lalu setelah HP direstart.
  4. Tema gelap.
  5. Ubah ukuran widget.
  6. Hapus catatan yang sedang tampil.
  7. Sembunyikan tab di layar Widget.
  8. Tap teks catatan membuka layar ubah.
- [ ] **Step 4:** Catat hasil di ledger. Perbaiki yang gagal sebelum Tahap 2.
