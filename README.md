# Sistem Utang dan Pembayaran Supplier

Sistem berbasis web untuk mencatat utang supplier dan pembayaran serta memantau status pelunasannya di PT Fatma Furniture.

🌐 **Demo website:** [Sistem Utang & Pembayaran Supplier](https://fatmaak29.github.io/Sistem-Utang-dan-Pembayaran-Suplier/)

## Fitur

- Ringkasan data utang dan pembayaran pada dashboard.
- Pencatatan dan pengelolaan data supplier.
- Supplier dapat dinonaktifkan/diaktifkan kembali oleh Admin tanpa menghapus transaksi lama.
- Pencatatan utang dengan nomor invoice, tanggal, jatuh tempo, dan keterangan.
- Pencatatan pembayaran sebagian maupun pelunasan.
- Pencatatan referensi, keterangan, serta bukti pembayaran privat (JPG/JPEG/PNG/PDF, maksimal 5 MB).
- Pembaruan status utang otomatis: `Belum Lunas`, `Sebagian`, atau `Lunas`.
- Validasi agar jumlah pembayaran tidak melebihi sisa utang.
- Laporan utang, pembayaran, Aging Schedule, dan Kartu Utang Supplier dengan filter; Admin/Pengelola dapat mengekspor Excel atau mencetaknya.
- Pengingat utang terlambat dan yang jatuh tempo dalam 7 hari.
- Hak akses admin/staf dan log perubahan data khusus admin.
- Registrasi mandiri dengan role Pengunjung; Pengunjung hanya melihat data simulasi tanpa akses ke tabel transaksi utama.
- Pemulihan password melalui email Supabase Auth.
- Halaman login tetap muncul di setiap sesi; aplikasi tidak mengingat email atau menyimpan password.

## Mencetak laporan

Gunakan tombol **Cetak** pada halaman laporan. Untuk PDF, pilih **Save as PDF** sebagai tujuan cetak. Pilih kertas **A4**, nonaktifkan **Headers and footers** bawaan browser, dan aktifkan **Background graphics** agar warna laporan ikut tercetak. Kartu Utang menggunakan orientasi portrait; laporan lainnya menggunakan landscape. Nomor halaman mengikuti dukungan browser terhadap CSS page margin boxes.

## Teknologi

- Frontend: HTML, CSS, JavaScript.
- Ekspor laporan: ExcelJS untuk membuat file `.xlsx` dengan format dan styling Excel.
- Database: PostgreSQL di Supabase.
- Akses database: Supabase JavaScript client v2 melalui CDN.

## Struktur Proyek

```text
backend/
  config.js                 Konfigurasi koneksi Supabase

database/
  database.sql              Tabel, indeks, RLS, dan fungsi database
  migration_role_viewer.sql Registrasi dan pengamanan role Pengunjung

docs/
  skema-database-erd.md     Dokumentasi kamus data dan ERD

frontend/
  css/
    style.css               Gaya antarmuka
  html/
    index.html              Halaman utama aplikasi
  js/
    script.js               Interaksi UI dan akses data
```

## Persiapan Supabase

1. Buat proyek di Supabase dan siapkan database PostgreSQL.
2. Buka **SQL Editor** pada proyek Supabase, lalu jalankan isi [`database/database.sql`](database/database.sql).
3. Buka [`backend/config.js`](backend/config.js) dan sesuaikan `SUPABASE_URL` serta `SUPABASE_KEY` dengan URL proyek dan publishable/anon key yang sesuai.
4. Di **Authentication → Settings**, tetapkan **Minimum password length** menjadi `8`, tetapi biarkan pendaftaran akun baru nonaktif sampai migration dan policy Storage selesai diterapkan. Pendaftaran aplikasi hanya menerima nama, email, dan password; role tidak dapat dipilih dari form.
5. Setelah migration role viewer dijalankan, setiap akun baru otomatis mendapat role **Pengunjung** (`viewer`) melalui trigger database. Pengunjung hanya melihat data simulasi; tidak dapat membaca atau mengubah tabel transaksi. Akun yang sudah ada tanpa baris role saat migration dijalankan dipertahankan sebagai **Pengelola** (`staff`), sedangkan baris Admin yang sudah ada tetap Admin. Untuk menetapkan role Admin atau Pengelola secara manual, gunakan SQL Editor dan ganti email contoh dengan email akun yang sudah terdaftar:

   ```sql
   -- Gunakan 'admin' untuk Admin atau 'staff' untuk Pengelola.
   INSERT INTO public.user_roles (user_id, role)
   SELECT id, 'admin'
   FROM auth.users
   WHERE lower(email) = lower('email-admin@contoh.com')
   ON CONFLICT (user_id)
   DO UPDATE SET role = EXCLUDED.role;
   ```

   Pastikan akun ditemukan dengan memeriksa **Authentication → Users** atau menjalankan `SELECT id, email FROM auth.users WHERE lower(email) = lower('email-admin@contoh.com');` terlebih dahulu. Jangan memberikan role melalui `user_metadata` atau dari browser; hanya tabel `user_roles` yang menentukan role.
6. Di **Authentication → URL Configuration → Redirect URLs**, izinkan alamat halaman aplikasi lokal dan produksi yang digunakan, misalnya:
   - `http://localhost:8000/frontend/html/index.html`
   - `https://fatmaak29.github.io/Sistem-Utang-dan-Pembayaran-Suplier/frontend/html/index.html`

   Sesuaikan URL produksi dengan alamat deployment aktual. Pengaturan ini diperlukan untuk tautan reset password.
7. Untuk instalasi baru, jalankan migration dengan urutan: `database/database.sql` → `database/migrasi-akses-pengelola.sql` → [`database/migrasi-final-debugging.sql`](database/migrasi-final-debugging.sql) → [`database/migrasi-otomatisasi-referensi-pembayaran.sql`](database/migrasi-otomatisasi-referensi-pembayaran.sql) → [`database/migration_role_viewer.sql`](database/migration_role_viewer.sql). Untuk database lama, periksa skema dan policy aktual dengan query inspeksi di bagian atas migration viewer sebelum menerapkannya. Migration ini tidak menghapus data; migration ini memberi role `staff` pada akun lama yang belum mempunyai baris role, lalu memasang trigger `viewer` untuk akun baru.
8. Di **Storage → Buckets**, buat atau buka bucket `bukti-pembayaran`, lalu setel **Private**, batas ukuran `5 MB`, dan MIME type `image/jpeg`, `image/png`, `application/pdf`. Di **Storage → Policies** untuk `storage.objects`, buat policy berikut lewat Dashboard. Ini diperlukan karena tabel Storage dimiliki `supabase_storage_admin`, bukan role `postgres` yang digunakan SQL Editor:

   | Policy | Operasi | Role | Kondisi |
   | --- | --- | --- | --- |
   | `bukti_pembayaran_roles_read` | SELECT | `authenticated` | `bucket_id = 'bukti-pembayaran' AND public.current_user_role() IN ('admin', 'staff')` |
   | `bukti_pembayaran_owner_insert` | INSERT | `authenticated` | `bucket_id = 'bukti-pembayaran' AND public.current_user_role() IN ('admin', 'staff') AND (storage.foldername(name))[1] = auth.uid()::TEXT` |
   | `bukti_pembayaran_owner_orphan_cleanup` | DELETE | `authenticated` | `bucket_id = 'bukti-pembayaran' AND public.current_user_role() IN ('admin', 'staff') AND (storage.foldername(name))[1] = auth.uid()::TEXT AND NOT EXISTS (SELECT 1 FROM public.pembayaran p WHERE p.bukti_path = storage.objects.name)` |

   Gunakan kondisi pada kolom **USING** untuk SELECT/DELETE dan **WITH CHECK** untuk INSERT. Jangan membuat policy `Public Access` atau policy untuk role `anon`. Pastikan policy lain di `storage.objects` tidak memberikan akses lebih luas.
9. Setelah migration berhasil dan Storage sudah private serta ketiga policy di atas tersedia, aktifkan pendaftaran akun baru dan nonaktifkan **Confirm email** pada provider Email agar akun dapat langsung masuk tanpa verifikasi email.
10. Pastikan seluruh SQL berhasil dan Storage telah dikonfigurasi sebelum membuka aplikasi. Buat cadangan dan terapkan hanya migration yang sesuai versi skema. Migration tidak dijalankan otomatis oleh aplikasi.

Jika muncul error terkait izin atau schema cache, periksa proyek Supabase yang digunakan, pastikan migration final berhasil dijalankan, lalu muat ulang aplikasi. `migrasi-akses-pengelola.sql` hanya menyelaraskan policy RLS; migration final diperlukan untuk RPC transaksi dan skema void terbaru.

Jangan masukkan `service_role` key ke frontend atau repository. Key yang digunakan browser memang bersifat publik; keamanan akses harus ditegakkan melalui kebijakan RLS yang membatasi pengguna.

> **Hak akses:** **Admin** dapat membatalkan utang/pembayaran dengan alasan, mengaktifkan/nonaktifkan supplier, dan membaca log aktivitas. **Pengelola** dapat mengelola supplier, mencatat utang dan pembayaran, serta melihat laporan. **Pengunjung** hanya melihat data simulasi fiktif dan laporan. Role transaksi dibatasi kembali oleh RLS, privilege tabel, trigger, kebijakan Storage, serta pemeriksaan RPC; mengubah tampilan di browser tidak memberi akses ke data utama.

### Pengujian Hak Akses

1. Masuk dengan akun Admin lama: pastikan seluruh fitur sebelumnya, termasuk pembatalan, status supplier, dan log aktivitas, tetap tersedia.
2. Masuk dengan akun Pengelola lama: pastikan supplier, pencatatan utang/pembayaran, dan laporan tetap berfungsi.
3. Daftar akun baru: pastikan akun langsung masuk sebagai Pengunjung dan `user_roles.role` bernilai `viewer`.
4. Sebagai Pengunjung, pastikan tabel menampilkan data bertanda simulasi, pencarian/filter/keempat laporan berfungsi, dan form perubahan maupun bukti pembayaran tidak tampil.
5. Untuk memastikan batas server, coba baca tabel transaksi, panggil RPC transaksi, dan akses bucket bukti sebagai Pengunjung; permintaan harus ditolak RLS/Storage. Pastikan tabel `user_roles` juga menolak perubahan oleh Pengunjung.

## Menjalankan Aplikasi

Karena halaman memuat library Supabase melalui CDN, jalankan aplikasi melalui web server lokal, bukan dengan membuka file HTML menggunakan protokol `file://`.

Dari direktori root proyek, jalankan:

```powershell
python -m http.server 8000
```

Lalu buka alamat berikut pada browser:

```text
http://localhost:8000/frontend/html/index.html
```

Alternatifnya, gunakan ekstensi VS Code seperti Live Server dan buka `frontend/html/index.html` melalui server tersebut. Koneksi internet diperlukan untuk memuat Supabase JS dari CDN dan mengakses proyek Supabase.

## Alur Data Pembayaran dan Pembatalan

Frontend memanggil fungsi database berikut melalui Supabase RPC:

- `catat_pembayaran`: membuat transaksi pembayaran dan detail alokasinya, memvalidasi sisa utang, lalu memperbarui status utang.
- `catat_utang`: memvalidasi supplier aktif, invoice unik, tanggal, dan nominal utang.
- `batal_pembayaran`: khusus Admin; menandai pembayaran batal beserta alasan, mempertahankan jejak audit, dan menghitung ulang status.
- `batal_utang`: khusus Admin; menolak pembatalan bila masih ada pembayaran aktif.
- `ubah_status_supplier`: khusus Admin; menonaktifkan/mengaktifkan supplier tanpa menghilangkan transaksi historis.
- `perbarui_utang`: mengizinkan pembaruan keterangan/invoice yang sesuai; supplier, tanggal, jatuh tempo, dan nominal tetap tidak dapat diubah setelah pencatatan agar saldo historis stabil.

Semua mutasi buku utang/pembayaran dilakukan melalui RPC. Kunci baris utang menyerialkan pencatatan/pembatalan pembayaran untuk mencegah pembayaran berlebih. Koreksi supplier/tanggal/jatuh tempo/nominal dilakukan dengan pembatalan oleh Admin dan pencatatan transaksi pengganti, bukan mengubah transaksi yang sudah diposting. Laporan historis menghitung transaksi sampai tanggal efektif pembatalan dalam zona waktu `Asia/Jakarta`. Perubahan transaksi dan status supplier dicatat pada `audit_logs`; hanya Admin yang dapat membacanya.

## Dokumentasi Database

Lihat [Dokumentasi Skema dan ERD](docs/skema-database-erd.md) untuk diagram relasi, kamus data, constraint, indeks, aturan bisnis, serta batasan skema.

## Penyempurnaan SIA

Migration final tersedia di [`database/migrasi-final-debugging.sql`](database/migrasi-final-debugging.sql). Migration ini menjadi sumber terkini untuk aturan transaksi, pembatalan, serta supplier aktif/nonaktif. Bucket privat `bukti-pembayaran` dan policy Storage harus dikonfigurasi melalui Dashboard sesuai langkah di atas karena tabel Storage dikelola oleh role `supabase_storage_admin`. File [`database/migrasi-penyempurnaan-sia.sql`](database/migrasi-penyempurnaan-sia.sql) adalah migration terdahulu; migration final sudah mencakup penambahan kolomnya.

Migration [`database/migrasi-otomatisasi-referensi-pembayaran.sql`](database/migrasi-otomatisasi-referensi-pembayaran.sql) membuat nomor referensi pembayaran secara atomik berdasarkan tanggal pembayaran. Jalankan setelah migration final melalui Supabase **SQL Editor**. Referensi lama tetap dipertahankan; index unik hanya mencakup referensi yang dibuat otomatis sehingga data lama kosong atau duplikat tidak dihapus atau menghalangi migration. Buat cadangan dan minta persetujuan sebelum menerapkannya pada database aktif.
