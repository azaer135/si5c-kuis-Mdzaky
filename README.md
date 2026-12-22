# Catatan Pembelajaran — RESTful API Student Organizations

## Status Topik

Project ini sudah disesuaikan dengan **topik Student Organizations**.

- Endpoint utama: `/student-organizations`
- Nama mahasiswa: M. Dzaky Aburrahman
- NIM: 2428240148p
- Nomor topik: 38
- Server backend: `http://localhost:3000`
- Frontend: `http://localhost:5173`

## Fungsi yang Dibuat atau Diubah

### 1. Data awal `studentOrganizations`

Menyimpan minimal tiga data UKM dalam array JavaScript:

- UKM Paduan Suara
- UKM Basket
- UKM Robotika

Setiap data memiliki `id`, `nama`, `jenis`, `ketua`, `tahunBerdiri`, dan `jumlahAnggota`.

### 2. `nextId`

Digunakan untuk membuat ID baru secara otomatis pada proses POST.

Contoh:

```js
id: nextId++
```

### 3. `validateData(body)`

Memeriksa data sebelum disimpan atau diubah:

- `nama`, `jenis`, `ketua`, dan `jumlahAnggota` wajib diisi.
- `jenis` hanya boleh akademik, olahraga, seni, atau sosial.
- `jumlahAnggota` harus berupa angka dan tidak boleh negatif.
- `tahunBerdiri`, jika ada, harus berupa angka.

Jika tidak valid, fungsi mengirim response status **400**.

### 4. `parseId(value)`

Mengubah parameter `:id` menjadi angka dan memastikan ID berupa bilangan bulat positif.

### 5. `errorResponse(res, status, message, data)`

Membuat response error atau response operasi dengan format:

```json
{
  "status": "error",
  "message": "Pesan",
  "data": null
}
```

## Endpoint Backend

### Informasi API

```text
GET /
```

Mengembalikan nama mahasiswa, NIM, nomor topik, dan daftar endpoint.

### Menampilkan semua organisasi

```text
GET /student-organizations
```

Mengembalikan array data langsung, tanpa status atau message.

### Filter berdasarkan jenis

```text
GET /student-organizations?jenis=seni
```

Filter lama `jenis` tetap didukung. Data organisasi sekarang menyimpan referensi `kategoriId` dan respons list menyertakan objek `kategori`.

### CRUD kategori

Kategori disimpan terpisah pada collection MongoDB `categories`. Daftar kategori bisa dibaca melalui:

```text
GET /categories
GET /categories/:id
```

Mutasi kategori memerlukan header `x-api-key`:

```text
POST /categories
PUT /categories/:id
DELETE /categories/:id
```

Contoh body kategori:

```json
{
  "nama": "Lingkungan",
  "slug": "lingkungan",
  "icon": "🌱"
}
```

Kategori yang masih dipakai organisasi tidak dapat dihapus (HTTP **409**). Nama dan slug dapat diperbarui tanpa memutus hubungan organisasi.
Ikon kategori dipilih dari 10 ikon yang disediakan, bukan diisi sebagai teks bebas.

### Hubungan kategori-organisasi

Saat membuat organisasi, kirim `kategoriId` dari response `GET /categories`:

```json
{
  "nama": "UKM Pecinta Alam",
  "kategoriId": "ID_KATEGORI",
  "ketua": "Nadia Putri",
  "jumlahAnggota": 12
}
```

Frontend memuat kategori dari API untuk filter, label daftar, dan pilihan kategori organisasi. Tombol **Kelola kategori** menyediakan tambah, edit, dan hapus.

### Menampilkan satu organisasi

```text
GET /student-organizations/:id
```

Mengembalikan satu objek berdasarkan ID.

Skenario ID tidak ditemukan menghasilkan status **404**.

### Menambah organisasi

```text
POST /student-organizations
```

Contoh body:

```json
{
  "nama": "UKM Paduan Suara",
  "jenis": "seni",
  "ketua": "Maria Anggraini",
  "tahunBerdiri": 2008,
  "jumlahAnggota": 65
}
```

Berhasil menghasilkan status **201** dan ID baru otomatis.
Pembuatan harus dilakukan oleh pengguna yang sudah login; server mencatat ID pembuat dari sesi dan bukan dari body request.

### Mengubah seluruh data organisasi

```text
PUT /student-organizations/:id
```

Menggantikan seluruh field organisasi pada ID tertentu.

- Data tidak ditemukan: **404**
- Field tidak valid: **400**
- Berhasil: **200**

### Menghapus organisasi

```text
DELETE /student-organizations/:id
```

Penghapusan memerlukan sesi login dan hanya pembuat kegiatan yang boleh melakukannya. Pengguna lain menerima status **403**. Sesi diterbitkan ketika login, berlaku selama tujuh hari, dan dikirim sebagai header `Authorization: Bearer <token>`.

Berhasil mengembalikan:

```json
{
  "status": "success",
  "message": "Data organisasi mahasiswa dengan id 1 berhasil dihapus",
  "data": null
}
```

## Fitur Bergabung dan Keluar

### Bergabung

```text
POST /student-organizations/:id/join
```

Menambah `jumlahAnggota` sebanyak satu.

### Keluar

```text
POST /student-organizations/:id/leave
```

Mengurangi `jumlahAnggota` sebanyak satu.

Jumlah anggota tidak akan dikurangi menjadi angka negatif.
Setiap aksi Bergabung/Keluar sekarang disimpan sebagai record pada collection `memberships` dan memerlukan sesi login. Satu pengguna hanya dapat bergabung satu kali pada organisasi yang sama.

### Halaman anggota

Menu **Anggota** menampilkan direktori mahasiswa yang bergabung ke organisasi, nama/kelas, organisasi, kategori, dan tanggal bergabung. Daftar dapat dicari dan difilter ke keanggotaan pengguna yang sedang login.

```text
GET /members
DELETE /members/:id
```

Daftar anggota memerlukan header sesi `Authorization: Bearer <token>`. Menghapus anggota memerlukan sesi admin. Record keanggotaan baru tercatat sejak fitur ini aktif; jumlah anggota awal yang tersimpan di organisasi tidak otomatis membuat daftar mahasiswa.

## Login dan kewenangan admin

- Atur `ADMIN_CODE` pada file `.env` lokal server dengan kode rahasia 8–32 digit. Jangan masukkan kode asli ke Git, frontend, atau chat.
- Admin masuk melalui `/admin/login`. Kode hanya diperiksa di backend; aplikasi tidak menyediakan fitur untuk mengubahnya. Operator server dapat menggantinya dengan mengubah environment variable secara manual.
- Maksimal lima percobaan login admin per alamat IP dalam 15 menit. Gunakan HTTPS jika aplikasi dipasang di luar komputer lokal.
- Sesi admin dapat menghapus kegiatan apa pun dan mengeluarkan anggota dari direktori. Permintaan dari pengguna non-admin ditolak server dengan HTTP **403**.

## Fungsi Frontend

### `loadOrganizations()`

Mengambil data dari backend menggunakan `fetch('/api/student-organizations')`.

Fungsi ini:

- menyimpan data ke state `organizations`;
- menampilkan loading saat mengambil data;
- menampilkan pesan jika API gagal.

### `toggleMembership(item)`

Mengelola tombol **Bergabung** dan **Keluar**.

Alur kerja:

1. Mengecek apakah ID organisasi sudah tersimpan sebagai organisasi yang diikuti.
2. Memanggil endpoint `/join` atau `/leave`.
3. Memperbarui jumlah anggota pada halaman.
4. Menyimpan status keanggotaan ke `localStorage`.
5. Menampilkan pesan singkat berupa toast.

### Pencarian dan filter

Frontend menggunakan `useMemo` untuk menyaring organisasi berdasarkan:

- kata kunci pencarian;
- nama organisasi;
- nama ketua;
- jenis organisasi.

### Komponen tampilan

Frontend menampilkan:

- dashboard organisasi;
- statistik jumlah organisasi;
- statistik total anggota;
- kartu setiap UKM;
- tombol Bergabung/Keluar;
- popup detail organisasi;
- tampilan responsif untuk desktop dan mobile.

## Status HTTP

| Kode | Kegunaan |
|---|---|
| 200 | GET, PUT, DELETE, JOIN, dan LEAVE berhasil |
| 201 | POST berhasil menambah data |
| 400 | Field tidak valid atau ID tidak valid |
| 404 | Data atau endpoint tidak ditemukan |

## Cara Menjalankan

Terminal backend:

```powershell
cd c:\Users\user602\Music\si5c-kuis-Mdzaky
npm run dev
```

Terminal frontend:

```powershell
cd c:\Users\user602\Music\si5c-kuis-Mdzaky\frontend
npm run dev
```

Akses:

```text
http://localhost:3000
http://localhost:5173
```

## Catatan

Data sekarang disimpan permanen pada MongoDB dan tidak kembali ke data awal hanya karena server direstart. Data awal hanya dimasukkan saat collection masih kosong.

## API Key

Seluruh operasi mutasi `POST`, `PUT`, dan `DELETE` pada `/student-organizations`, termasuk join dan leave, memerlukan header:

```text
x-api-key: <nilai API_KEY pada .env>
```

Tanpa API key atau dengan API key salah, server mengembalikan status **401**.

## Struktur Project saat Ini

Project menggunakan struktur folder lama:

```text
app.js
routes/
  studentorganizationRoute.js
controller/
  studentOrganiztioncontroller.js
model/
  StudentOrganization.js
middleware/
  logger.js
  error.js
  apikey.js
```

- `app.js`: koneksi MongoDB, middleware, endpoint root, dan pemasangan route
- `routes/studentorganizationRoute.js`: daftar endpoint serta proteksi API key
- `controller/studentOrganiztioncontroller.js`: validasi dan kontrol response
- `model/StudentOrganization.js`: schema Mongoose dan operasi MongoDB

## Menggunakan MongoDB Atlas

Backend mendukung MongoDB lokal maupun Atlas melalui Mongoose. File `.env` tidak dimasukkan ke Git; gunakan `.env.example` sebagai template dan buat `.env` di folder utama project.

1. Di Atlas, buat cluster dan **database user**. Database user berbeda dari akun login Atlas.
2. Pada **Network Access**, izinkan alamat IP komputer/server yang menjalankan backend. Hindari membuka akses dari semua IP untuk deployment produksi.
3. Ambil connection string **Drivers → Node.js**, lalu isi `MONGODB_URI` di `.env`. Ganti placeholder username, password, dan host; URL-encode karakter khusus pada password.
4. Atur `MONGODB_DB` ke nama database yang ingin digunakan, misalnya `dzaky`. Nilai ini mengambil prioritas atas nama database yang mungkin ada di URI. Jika tidak diatur, aplikasi menggunakan nama dari URI, atau `dzaky` bila URI tidak menyebut database.
5. Isi `API_KEY` dengan nilai privat dan `ADMIN_CODE` dengan 8–32 digit. Jangan membagikan atau meng-commit `.env`.
6. Jalankan backend dengan `npm run dev`. Jika koneksi gagal, periksa host/credential, IP allow list, dan izin database user (read/write pada database yang dipilih).

Contoh format URI Atlas (gunakan nilai asli dari Atlas, jangan menyalin placeholder):

```text
mongodb+srv://<DB_USER>:<URL_ENCODED_PASSWORD>@<CLUSTER_HOST>/?retryWrites=true&w=majority&appName=<APP_NAME>
```

Konfigurasi koneksi tetap menggunakan opsi bawaan driver Mongoose, tanpa menetapkan ukuran pool atau timeout khusus.
