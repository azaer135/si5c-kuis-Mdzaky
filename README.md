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

Menggunakan `req.query.jenis` untuk mengambil data yang jenisnya sesuai.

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
x-api-key: alamak_12
```

Contoh penggunaan:

```text
POST /student-organizations
x-api-key: alamak_12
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
