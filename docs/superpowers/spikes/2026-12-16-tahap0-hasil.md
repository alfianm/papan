# Hasil Uji Coba Tahap 0 — Papan

Tanggal: 2026-12-16
Plan: `docs/superpowers/plans/2026-12-16-papan-tahap0-ujicoba.md`
Build preview: EAS `27500bc0-363e-4cad-bf81-e6d3ec75bdb5` (APK ±110 MB, semua ABI)

## Perangkat

- Merek: Samsung (dilihat dari tampilan layar utama dan screenshot). Model dan versi Android tidak dicatat.
- Optimasi baterai: bawaan, tidak diubah. M9 tidak dijalankan karena tidak ada tes yang gagal.

## Hasil matriks

Pengguna melaporkan semua tes M3–M10 "aman" tanpa merinci per tes. Angka ms per tap juga tidak dicatat.

| Tes | Build | Kondisi | Hasil |
|---|---|---|---|
| M1 | development | Metro menyala | Lolos, setelah dua perbaikan (lihat di bawah) |
| M2 | development | Metro mati | Tidak dilaporkan terpisah; hasilnya tidak memengaruhi keputusan |
| M3 | preview | digeser dari recents | Lolos |
| M4 | preview | paksa berhenti | Lolos |
| M5 | preview | 5 tap cepat | Lolos |
| M6 | preview | setelah restart HP | Lolos |
| M7 | preview | Selesai di notifikasi setelah digeser dari recents | Lolos |
| M8 | preview | Tunda di notifikasi setelah paksa berhenti | Lolos |
| M9 | preview | optimasi baterai dimatikan | Tidak dijalankan (tidak diperlukan) |
| M10 | preview | izin notifikasi ditolak | Lolos |

`error` dari SQLite tidak pernah dilaporkan muncul di widget.

## Masalah yang ditemukan di M1

1. **React Compiler merusak widget.** Template Expo menyalakan `experiments.reactCompiler`. Compiler itu mengubah komponen widget sehingga memakai hook, dan library menolaknya dengan error "Invalid Hook Call detected in SpikeWidget". Perbaikannya: baris `'use no memo';` di awal file komponen widget (commit 87767f5). **Tahap 1 wajib memasang baris yang sama di setiap file yang berisi komponen widget.**
2. **Tombol notifikasi tampak tidak bekerja.** Setelah diberi log diagnostik, listener untuk kondisi aplikasi terbuka, dan penutupan notifikasi setelah aksi (commit 647fdd2), tombol Selesai/Tunda bekerja. Dari kode `expo-notifications` 58.1.11 (`ExpoHandlingDelegate.handleNotificationResponse`, baris 150–177), perilakunya begini:
   - Aplikasi tidak di depan → native menjalankan task `registerTaskAsync`.
   - **Lalu, dalam langkah terpisah (bukan `else`), respons juga dikirim ke setiap `addNotificationResponseReceivedListener` yang terpasang.** Kalau belum ada listener (proses baru dinyalakan), respons diantrekan dan diteruskan begitu listener terpasang. Respons itu juga disimpan sebagai respons terakhir untuk `useLastNotificationResponse`.
   - Akibatnya, kalau aplikasi dibuka lalu ditinggal ke layar utama (proses masih hidup) dan tombol ditekan, **task dan listener sama-sama memproses aksi yang sama**. Di spike, `NOTIF_SELESAI` membalik centang dua kali dan `taps` naik 2. Matriks tidak menangkapnya karena M7 menggeser aplikasi keluar dan M8 memaksa berhenti.
   - Tombol dengan `opensAppToForeground: true` juga menjalankan task sekaligus membuka aplikasi, dan listener ikut menerima responsnya. Jadi jalur fallback itu punya masalah ganda yang sama.
   - Tombol dengan `opensAppToForeground: false` tidak menutup notifikasinya sendiri, jadi harus memanggil `dismissNotificationAsync`.

## Keputusan

1. **Library widget: tetap `react-native-android-widget`.** M3, M4, M5, dan M6 lolos. Fallback Jetpack Glance tidak dipakai.
2. **Lokasi ringkasan: SQLite** (tabel `settings`). `error` tidak pernah muncul di M3–M8, jadi handler widget dan task notifikasi bisa membaca dan menulis SQLite saat aplikasi ditutup.
3. **Notifikasi:** tombol tetap `opensAppToForeground: false`. Tahap 3 harus memenuhi semua ini:
   - **Setiap aksi notifikasi idempoten.** Simpan kunci `notification.request.identifier + actionIdentifier` yang sudah diproses di SQLite, lalu lewati kalau kunci itu sudah ada. Task dan listener sama-sama boleh menerima respons, tapi aksinya hanya diterapkan sekali.
   - **Selesai = "tandai selesai"**, bukan membalik status. Tunda hanya menjadwalkan satu notifikasi ulang per respons.
   - Menutup notifikasi setelah aksi, terlepas dari berhasil atau tidaknya pembaruan widget.
   - Kalau nanti beralih ke `opensAppToForeground: true`, aturan idempoten di atas tetap wajib.
   - Tahap 3 wajib menguji ulang skenario "aplikasi dibuka lalu ditinggal ke layar utama, tombol ditekan" dan memastikan aksinya terhitung sekali.

### Batas bukti

- **Bukti M8 lemah.** Paksa berhenti membatalkan alarm yang dipakai untuk menjadwalkan notifikasi, dan kemungkinan juga menghapus notifikasi yang sedang tampil. Jadi tombol Tunda setelah paksa berhenti mungkin tidak pernah bisa ditekan, dan cara pengguna menjalankan M8 tidak dicatat. Bukti bahwa task notifikasi berjalan setelah proses mati untuk sementara hanya bersandar pada M7.
- **Tahap 3 harus mengulang M7 dan M8 sambil membaca log.** Baris `boot: JS dimuat` yang langsung diikuti `task: dipanggil` membuktikan JS dinyalakan dari kondisi mati.
- **Konsekuensi untuk aplikasi:** setelah paksa berhenti, pengingat yang sudah dijadwalkan hilang sampai ada yang menjadwalkannya ulang, misalnya saat aplikasi dibuka.
- **Kecepatan tap belum terukur.** `lastMs` hanya mengukur baca-tulis SQLite, tanpa waktu menyalakan JS atau antrean. Keputusan 1 bersandar pada laporan pengguna bahwa widget terasa merespons, bukan pada angka.
- **Hanya satu HP Samsung** yang diuji, tanpa model dan versi Android. Xiaomi, Oppo, dan Vivo belum diuji.

## Catatan untuk Tahap 1

- Kode `src/spike/` dan layar uji `src/app/index.tsx` dibuang.
- Entry point kustom `index.ts` (registrasi handler widget dan task sebelum `expo-router/entry`) tetap dipakai.
- Ukuran APK bisa dipangkas nanti, misalnya hanya arm64 dan R8. Ini di luar lingkup Tahap 1.
