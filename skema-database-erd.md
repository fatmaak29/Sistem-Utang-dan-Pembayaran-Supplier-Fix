# Dokumentasi Skema Database

## Sistem Utang dan Pembayaran Supplier

**Organisasi:** PT Fatma Furniture  
**Platform database:** PostgreSQL / Supabase  
**Sumber skema:** [`database/database.sql`](../database/database.sql)  
**Status dokumen:** Menggambarkan struktur dan perilaku yang saat ini didefinisikan pada database.

> **Skema final:** Jalankan `database/migrasi-final-debugging.sql` secara manual melalui Supabase SQL Editor setelah migration akses, lalu jalankan `database/migrasi-referensi-pembayaran-atomik.sql`. Migration referensi ini menggantikan migration otomatisasi lama, mengisi nomor kosong, menegakkan keunikan, dan membuat nomor baru secara atomik. Migration tidak mengubah nominal, tanggal, saldo, atau status pembayaran.

---

## 1. Ringkasan

Database mengelola data pemasok, kewajiban utang kepada pemasok, pembayaran, hak akses, serta jejak perubahan. Empat tabel inti:

- `supplier`: identitas dan informasi kontak pemasok.
- `utang`: catatan kewajiban perusahaan kepada satu pemasok.
- `pembayaran`: informasi umum transaksi pembayaran, seperti tanggal dan metode.
- `detail_pembayaran`: penghubung transaksi pembayaran dengan utang sekaligus menyimpan nominal yang dialokasikan.

Dua tabel pendukung keamanan melengkapi tabel inti: `user_roles` menyimpan peran akun Supabase Auth, sedangkan `audit_logs` menyimpan perubahan pada tabel inti. `payment_reference_counters` adalah tabel pendukung internal yang menyimpan nomor terakhir per tanggal dan hanya dapat diubah oleh fungsi database. Supplier mempunyai flag aktif/nonaktif; transaksi yang dibatalkan tetap tersimpan dengan tanggal, alasan, dan pelaku pembatalan.

`detail_pembayaran` adalah entitas penghubung antara `pembayaran` dan `utang`. Dengan demikian, secara struktur relasi pembayaran dan utang adalah many-to-many: satu pembayaran dapat mempunyai beberapa detail untuk beberapa utang, dan satu utang dapat dibayar melalui beberapa pembayaran. Fungsi aplikasi saat ini membuat satu detail untuk satu utang pada setiap pemanggilan pencatatan pembayaran. `payment_reference_counters` menyimpan nomor terakhir per tanggal agar nomor pembayaran tetap unik dan tidak dipakai ulang setelah pembatalan.

---

## 2. Diagram ERD

```mermaid
erDiagram
    SUPPLIER ||--o{ UTANG : "memiliki"
    UTANG ||--o{ DETAIL_PEMBAYARAN : "dibayar melalui"
    PEMBAYARAN ||--|{ DETAIL_PEMBAYARAN : "memuat alokasi"

    SUPPLIER {
        BIGINT id_supplier PK
        VARCHAR nama_supplier
        TEXT alamat
        VARCHAR no_telp
        BOOLEAN is_active
    }

    UTANG {
        BIGINT id_utang PK
        BIGINT id_supplier FK
        DATE tanggal_utang
        DATE jatuh_tempo
        NUMERIC jumlah_utang
        VARCHAR status
        TEXT nomor_invoice
        TEXT keterangan
        TIMESTAMPTZ dibatalkan_at
    }

    PEMBAYARAN {
        BIGINT id_pembayaran PK
        DATE tanggal_pembayaran
        VARCHAR metode_pembayaran
        TEXT nomor_referensi
        TEXT bukti_path
        UUID dicatat_oleh
        TIMESTAMPTZ dibatalkan_at
    }

    DETAIL_PEMBAYARAN {
        BIGINT id_detail PK
        BIGINT id_pembayaran FK
        BIGINT id_utang FK
        NUMERIC jumlah_bayar
        TIMESTAMPTZ dibatalkan_at
    }
```

**Cara membaca kardinalitas:** `||` berarti tepat satu, `o{` berarti nol atau banyak, dan `|{` berarti satu atau banyak. Header dan detail pembayaran mempertahankan histori; pembatalan menggunakan metadata void, bukan penghapusan.

### Penjelasan relasi

1. **Supplier ke utang: satu ke banyak.** Satu pemasok dapat mempunyai nol atau banyak catatan utang. Setiap catatan utang wajib menunjuk tepat satu pemasok melalui `utang.id_supplier`.
2. **Utang ke detail pembayaran: satu ke banyak.** Satu utang dapat belum memiliki pembayaran atau memiliki beberapa alokasi pembayaran. Setiap detail wajib menunjuk tepat satu utang.
3. **Pembayaran ke detail pembayaran: satu ke banyak.** Satu pembayaran normal memiliki satu atau lebih detail alokasi. Setiap detail wajib menjadi bagian dari tepat satu header pembayaran.
4. **Pembayaran ke utang: banyak ke banyak melalui detail.** Relasi langsung tidak disimpan sebagai foreign key antarkedua tabel; `detail_pembayaran` menyimpan pasangan ID dan nominal untuk setiap alokasi.

---

## 3. Kamus Data

### 3.1 `supplier`

Menyimpan pihak pemasok yang menjadi sumber kewajiban pembayaran.

| Kolom | Tipe | Null? | Keterangan |
|---|---|---:|---|
| `id_supplier` | `BIGINT IDENTITY` | Tidak | Primary key yang dibuat otomatis. |
| `nama_supplier` | `VARCHAR(100)` | Tidak | Nama pemasok. |
| `alamat` | `TEXT` | Ya | Alamat pemasok. |
| `no_telp` | `VARCHAR(20)` | Ya | Nomor telepon pemasok. |
| `is_active` | `BOOLEAN` | Tidak | Supplier baru aktif secara default; hanya Admin dapat menonaktifkan/mengaktifkan melalui RPC. |
| `status_reason` | `TEXT` | Ya | Alasan perubahan status supplier, tercatat dalam audit log. |

### 3.2 `utang`

Menyimpan nilai kewajiban kepada pemasok, invoice, tanggal pencatatan/jatuh tempo, keterangan, status, dan metadata pembatalan.

| Kolom | Tipe | Null? | Keterangan |
|---|---|---:|---|
| `id_utang` | `BIGINT IDENTITY` | Tidak | Primary key yang dibuat otomatis. |
| `id_supplier` | `BIGINT` | Tidak | Foreign key ke `supplier.id_supplier`. |
| `tanggal_utang` | `DATE` | Tidak | Tanggal utang dicatat/terjadi. |
| `jatuh_tempo` | `DATE` | Ya | Boleh kosong pada baris legacy; wajib untuk utang baru. |
| `jumlah_utang` | `NUMERIC(15,2)` | Tidak | Nilai awal kewajiban; harus lebih besar dari nol. |
| `status` | `VARCHAR(20)` | Tidak | Status pelunasan; default `Belum Lunas`. Nilai yang diizinkan: `Belum Lunas`, `Sebagian`, `Lunas`. |
| `nomor_invoice` | `TEXT` | Ya | Wajib untuk transaksi baru; unique per supplier setelah normalisasi `UPPER(BTRIM(...))`. Data legacy tetap nullable. |
| `keterangan` | `TEXT` | Ya | Deskripsi asal transaksi. |
| `dibatalkan_at`, `alasan_batal`, `dibatalkan_by` | `TIMESTAMPTZ`, `TEXT`, `UUID` | Ya | Metadata void untuk audit dan pelaporan historis. |

### 3.3 `pembayaran`

Menyimpan informasi tingkat transaksi pembayaran. Nilai yang dialokasikan ke utang disimpan pada tabel detail, bukan pada header ini.

| Kolom | Tipe | Null? | Keterangan |
|---|---|---:|---|
| `id_pembayaran` | `BIGINT IDENTITY` | Tidak | Primary key yang dibuat otomatis. |
| `tanggal_pembayaran` | `DATE` | Tidak | Tanggal pembayaran. |
| `metode_pembayaran` | `VARCHAR(30)` | Tidak | Metode pembayaran; default `Tunai`. Fungsi pencatatan juga menggunakan `Tunai` bila nilai yang diberikan kosong. |
| `nomor_referensi` | `TEXT` | Tidak (setelah migration referensi) | Format `PAY-YYYYMMDD-NNNN`, unik dan tidak kosong. Dibuat oleh RPC database. |
| `keterangan`, `bukti_path` | `TEXT` | Ya | Deskripsi dan path bukti pada bucket privat. |
| `dicatat_oleh` | `UUID` | Ya | ID Auth pencatat pembayaran. |
| `dibatalkan_at`, `alasan_batal`, `dibatalkan_by` | `TIMESTAMPTZ`, `TEXT`, `UUID` | Ya | Metadata void yang mempertahankan histori. |

### 3.4 `detail_pembayaran`

Mencatat alokasi nominal dari suatu transaksi pembayaran kepada suatu utang.

| Kolom | Tipe | Null? | Keterangan |
|---|---|---:|---|
| `id_detail` | `BIGINT IDENTITY` | Tidak | Primary key yang dibuat otomatis. |
| `id_pembayaran` | `BIGINT` | Tidak | Foreign key ke `pembayaran.id_pembayaran`. |
| `id_utang` | `BIGINT` | Tidak | Foreign key ke `utang.id_utang`. |
| `jumlah_bayar` | `NUMERIC(15,2)` | Tidak | Nominal alokasi; harus lebih besar dari nol. |
| `dibatalkan_at`, `alasan_batal`, `dibatalkan_by` | `TIMESTAMPTZ`, `TEXT`, `UUID` | Ya | Metadata pembatalan detail dan koreksi saldo historis. |

Semua primary key menggunakan `BIGINT GENERATED BY DEFAULT AS IDENTITY`, sehingga PostgreSQL menghasilkan ID otomatis, tetapi nilai eksplisit tetap dimungkinkan ketika melakukan insert.

---

## 4. Integritas dan Aturan Relasi

### Foreign key dan penghapusan

| Relasi | Kebijakan pembaruan | Kebijakan penghapusan | Dampak |
|---|---|---|---|
| `utang.id_supplier` → `supplier.id_supplier` | `ON UPDATE CASCADE` | `ON DELETE RESTRICT` | Supplier yang direferensikan utang tidak dapat dihapus secara permanen. |
| `detail_pembayaran.id_pembayaran` → `pembayaran.id_pembayaran` | `ON UPDATE CASCADE` | `ON DELETE CASCADE` | Penghapusan langsung tetap dibatasi oleh hak tabel; transaksi keuangan dibatalkan dengan void. |
| `detail_pembayaran.id_utang` → `utang.id_utang` | `ON UPDATE CASCADE` | `ON DELETE RESTRICT` | Utang yang memiliki histori pembayaran tidak dihapus. |

### Constraint nilai

- `utang.jumlah_utang` harus lebih besar dari `0`.
- `detail_pembayaran.jumlah_bayar` harus lebih besar dari `0`.
- `utang.status` hanya menerima `Belum Lunas`, `Sebagian`, atau `Lunas`.
- Transaksi utang baru wajib memiliki nomor invoice dan jatuh tempo; baris legacy tetap boleh bernilai `NULL`.
- Unique index `id_supplier, UPPER(BTRIM(nomor_invoice))` mencegah invoice yang sama setelah normalisasi.
- Tanggal jatuh tempo tidak boleh mendahului tanggal utang. Pembayaran tidak boleh mendahului tanggal utang.
- Supplier, tanggal, jatuh tempo, dan nominal utang tidak dapat diubah setelah pencatatan untuk menjaga histori. Koreksi dilakukan dengan membatalkan transaksi lama (Admin) dan mencatat transaksi pengganti. Invoice dan keterangan dapat dikoreksi melalui RPC sebelum pembayaran, dengan perubahan tercatat pada audit log.

### Aturan yang dijalankan fungsi database

Prosedur PostgreSQL yang dipanggil aplikasi menambahkan pemeriksaan bisnis berikut:

- `catat_utang(...)` memvalidasi field wajib, supplier aktif, nominal, dan invoice unik.
- `catat_pembayaran(...)` mengunci utang, menghitung pembayaran aktif, memvalidasi tanggal, dan menolak pembayaran berlebih secara atomik.
- Status utang disinkronkan pada transaksi pembayaran dan pembatalan.
- `batal_pembayaran(...)` dan `batal_utang(...)` hanya dapat dipanggil Admin dengan alasan; transaksi tetap disimpan dan saldo berubah pada tanggal void.
- `ubah_status_supplier(...)` khusus Admin; status dan alasan perubahan masuk audit log.
- Trigger menolak perubahan langsung terhadap status, metadata void, pencatat, dan data transaksi finansial yang terkunci.

Mutation transaksi harus melalui RPC yang disediakan. Hak INSERT/UPDATE/DELETE tabel buku utang/pembayaran dicabut untuk `authenticated`; hanya pembacaan dan prosedur berotorisasi yang tersedia.

---

## 5. Alur Data Utama

### Mencatat utang

1. Pilih supplier aktif.
2. Frontend memanggil `catat_utang` dengan invoice, tanggal, nominal, dan keterangan.
3. Database memvalidasi data dan memulai status `Belum Lunas`.

### Mencatat pembayaran

1. Frontend mengunggah bukti ke bucket privat, kemudian memanggil `catat_pembayaran` dengan ID utang, tanggal, metode, nominal, referensi, keterangan, dan path bukti.
2. Fungsi memastikan utang tersedia, lalu mengunci barisnya dan menghitung pembayaran sebelumnya. RPC membuat referensi dengan format `PAY-YYYYMMDD-NNNN`; counter per tanggal diperbarui dengan `INSERT ... ON CONFLICT DO UPDATE`, sehingga permintaan bersamaan memperoleh urutan berbeda.
3. Jika nominal melampaui sisa utang atau pembuatan referensi gagal, seluruh transaksi database ditolak/di-rollback.
4. Jika valid, fungsi membuat baris `pembayaran` beserta nomor unik dan baris terkait di `detail_pembayaran`, kemudian memperbarui status `utang`.

Nomor urut mengambil nilai tertinggi dari referensi lama yang sesuai tanggal, termasuk transaksi yang dibatalkan. Referensi pembayaran tidak boleh kosong dan unik pada seluruh tabel. Migration memperbaiki baris lama yang tidak memiliki referensi dan nomor duplikat tanpa mengubah tanggal, nominal, status, maupun saldo.

### Membatalkan transaksi

Admin mengirim ID transaksi dan alasan ke RPC void. Database menyimpan timestamp, alasan, dan pelaku; laporan historis memasukkan transaksi sampai tanggal efektif pembatalan dan menampilkan koreksinya pada kartu utang. Supplier, tanggal, jatuh tempo, dan nominal yang keliru dikoreksi melalui void dan transaksi pengganti, bukan dengan mengubah nilai yang telah diposting.

### Ringkasan status

| Kondisi total pembayaran untuk utang | Status |
|---|---|
| Total pembayaran = 0 | `Belum Lunas` |
| Total pembayaran > 0 dan < jumlah utang | `Sebagian` |
| Total pembayaran >= jumlah utang | `Lunas` |

Dalam alur pencatatan normal, pembayaran yang membuat total melebihi jumlah utang ditolak, sehingga kondisi `>=` pada penentuan status pada praktiknya berarti lunas tepat pada jumlah utang.

---

## 6. Indeks

Skema membuat indeks berikut untuk mempercepat pencarian dan join berdasarkan foreign key:

- `idx_utang_supplier` pada `utang(id_supplier)`.
- `idx_detail_pembayaran` pada `detail_pembayaran(id_pembayaran)`.
- `idx_detail_utang` pada `detail_pembayaran(id_utang)`.
- `idx_utang_jatuh_tempo` untuk filter jatuh tempo.
- Unique expression index untuk invoice per supplier setelah normalisasi.
- `uq_pembayaran_nomor_referensi_normalized` memastikan referensi pembayaran unik setelah spasi luar dipangkas.
- `payment_reference_counters(tanggal_pembayaran, nomor_terakhir)` menyerialkan alokasi nomor pada tanggal yang sama.

Primary key juga memperoleh indeks melalui definisi primary key PostgreSQL.

---

## 7. Keamanan dan Catatan Operasional

- Row Level Security (RLS) diaktifkan pada empat tabel inti dan kedua tabel pendukung.
- Role `anon` tidak diberi hak akses tabel maupun fungsi RPC. Akun authenticated tanpa baris `user_roles` otomatis memakai role teknis `staff` (ditampilkan sebagai **Pengelola**).
- `public.current_user_role()` mengambil role eksplisit dari tabel `user_roles`, dengan default `staff`; sumber otorisasi bukan metadata profil yang dapat diubah pengguna. Role `admin` ditampilkan sebagai **Admin**.
- Hak akses yang diterapkan:

  | Role | Baca | Catat transaksi | Void transaksi | Status supplier | Baca audit |
  |---|---:|---:|---:|---:|---:|
  | `admin` | Ya | Ya | Ya | Ya | Ya |
  | `staff` | Ya | Ya | Tidak | Tidak | Tidak |

- Penetapan admin dilakukan sekali untuk akun pemilik lewat Supabase SQL Editor setelah akun tersedia di `auth.users`. Akun lainnya tidak memerlukan entri role dan otomatis berakses sebagai `staff`/Pengelola. Contoh bootstrap admin terdapat di README.
- `audit_logs` mencatat operasi, referensi pembayaran, serta perubahan status/void pada tabel inti. Detail lama dan baru disimpan dalam JSONB; akses baca hanya diberikan kepada Admin.
- Akun pengguna dikelola melalui Supabase Auth; aplikasi tidak menyediakan pendaftaran publik. Jangan izinkan pendaftaran umum kecuali kebijakan akses diubah sesuai kebutuhan.
- RPC transaksi berjalan dengan `SECURITY DEFINER`, `search_path` kosong, pemeriksaan `auth.uid()`/role, dan hak EXECUTE dibatasi ke `authenticated`.
- Penghapusan permanen transaksi tidak diberikan ke role aplikasi. Supplier dinonaktifkan, bukan dihapus.
- Bucket bukti pembayaran privat membatasi ukuran 5 MB dan MIME ke JPEG, PNG, serta PDF; objek yang terhubung ke transaksi tidak dapat diganti atau dihapus lewat klien.

---

## 8. Batasan Model Saat Ini

Catatan operasional:

- Penghapusan akun Auth tidak menghapus catatan audit historis; `actor_id` pada log tidak memakai foreign key agar riwayat tetap utuh.
- Bucket bukti hanya menerima JPEG/JPG, PNG, dan PDF; UI memakai signed URL sementara untuk melihat bukti.
- Data legacy yang belum memiliki nomor invoice atau jatuh tempo tetap tersimpan; persyaratan berlaku pada utang baru.
- Laporan klien memuat seluruh halaman Supabase agar hitungan tidak terpotong pada batas default API.

Laporan saldo historis menggunakan timestamp pembatalan sebagai tanggal efektif koreksi dan zona waktu `Asia/Jakarta`.

---

## 9. Ringkasan Relasi

| Entitas asal | Kardinalitas | Entitas tujuan | Implementasi |
|---|---|---|---|
| Supplier | 1 : 0..N | Utang | `utang.id_supplier` |
| Utang | 1 : 0..N | Detail pembayaran | `detail_pembayaran.id_utang` |
| Pembayaran | 1 : 1..N pada alur normal | Detail pembayaran | `detail_pembayaran.id_pembayaran` |
| Utang | M : N terhadap pembayaran | Pembayaran | Dimediasi tabel `detail_pembayaran` |

Dokumen ini merangkum skema pada `database/database.sql`. Jika tabel, fungsi, kebijakan RLS, atau aturan bisnis berubah, diagram dan deskripsi ini perlu diperbarui agar tetap sejalan dengan implementasi.
