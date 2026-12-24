# Laporan Praktikum Pertemuan 14 — Integrasi Telegram Bot (KameraKu)

**Nama:** M. Indra Ardian Saputra  
**NIM:** 20240140160  
**Proyek:** PAW-Project-KameraKu  

---

## 1. Tujuan Praktikum
- Mengintegrasikan aplikasi web **KameraKu** (Express.js + PostgreSQL) dengan **Telegram Bot** (`KameraKu_Bot`).
- Mengaktifkan *long polling* untuk merespons perintah interaktif seperti `/start` dan `/stok`.
- Mengirim notifikasi pemesanan baru secara *non-blocking* ke chat admin saat pembuatan pemesanan (`createBooking`) berhasil.
- Menguji resiliensi sistem ketika pengiriman notifikasi ke Telegram gagal.

---

## 2. Pembuatan Bot & Konfigurasi Environment
Bot dibuat melalui `@BotFather` dengan username **`KameraKu_Bot`**. Konfigurasi rahasia disimpan di file `.env` (tidak di-commit ke repository):

- `TELEGRAM_BOT_TOKEN`: Token API dari `@BotFather`.
- `TELEGRAM_CHAT_ID`: ID chat tujuan untuk menerima notifikasi pemesanan admin.

> *Catatan keamanan: Nilai token dan chat ID asli tidak dicantumkan pada laporan maupun repository.*

![Pembuatan Bot di BotFather](../SS/botfather.png)

---

## 3. Implementasi & Penempatan Kode

| File | Peran |
| :--- | :--- |
| `services/telegramServices.js` | Helper pengiriman pesan Telegram dan fungsi `notifyNewBooking()` untuk notifikasi pemesanan baru. |
| `services/telegramBotPolling.js` | Layanan *long polling* (`startTelegramPolling`) untuk menangani perintah bot seperti `/start` dan `/stok`. |
| `app.js` | Mengimpor `ProductModel` dan `startTelegramPolling`, lalu memanggil `initTelegramBot()` di dalam `app.listen(...)` agar polling otomatis aktif saat server berjalan. |
| `controllers/apiController.js` | Memanggil `notifyNewBooking()` secara *non-blocking* (dengan `.catch()`) di dalam fungsi `createBooking` setelah data pemesanan berhasil disimpan. |

---

## 4. Hasil Pengujian End-to-End

| No | Skenario Pengujian | Ekspektasi | Hasil | Bukti |
| :---: | :--- | :--- | :--- | :--- |
| 1 | Server & Polling Aktif (`npm start`) | Server berjalan di port `3000`, terhubung ke `kameraku_db`, dan polling Telegram aktif tanpa `409 Conflict`. | Berhasil | `../SS/server-polling.png` |
| 2 | Command `/start` & `/stok` | Bot membalas salam dan menampilkan daftar unit beserta `jumlah_unit` sesuai tabel `produk`. | Berhasil | `../SS/bot-stok.png` |
| 3 | Notifikasi Sewa Baru | Pemesanan baru tersimpan (`201`) dan notifikasi masuk ke chat admin Telegram. | Berhasil | `../SS/notif-booking.png` |
| 4 | Resiliensi Gagal Kirim | Saat kredensial Telegram diuji tidak valid, pembuatan pemesanan tetap `201` dan server tidak *crash*. | Berhasil | `../SS/gagal-kirim.png` |

### Lampiran Bukti Pengujian

**1. Server Berjalan & Polling Aktif**  
![Server dan Polling Aktif](../SS/server%20berjalan.png)

**2. Pengujian Command `/start` dan `/stok` di Telegram**  
![Command /start dan /stok](../SS/pengujian.png)

---

## 5. Kendala & Penyelesaian
- **Bot tidak merespons `/start` dan `/stok` (pesan hanya centang dua):** Penyebabnya ada di `app.js` karena `ProductModel` dan `startTelegramPolling` belum di-`require`, serta fungsi `initTelegramBot()` belum dipanggil di dalam `app.listen(...)`. Setelah diperbaiki dan server di-restart, bot merespons normal.
- **Keamanan Repository:** File `.env` dipastikan tetap diabaikan oleh `.gitignore` sehingga token bot tidak ikut ter-push ke GitHub.

---

## 6. Kesimpulan
Integrasi Telegram Bot pada aplikasi **KameraKu** berjalan sesuai target: perintah pengecekan stok mengambil data langsung dari PostgreSQL, notifikasi pemesanan baru terkirim secara *non-blocking*, dan kegagalan pengiriman ke Telegram tidak menjatuhkan alur utama aplikasi.