# MediConnect — Platform Janji Temu Dokter Online

Platform MERN (MongoDB, Express, React, Node.js) dengan arsitektur MVC untuk menghubungkan pasien, dokter, dan administrator.

## Fitur Utama

**Pasien**
- Registrasi aman (bcrypt + validasi Zod, registrasi publik selalu menjadi pasien) & login berbasis JWT
- Cari dokter di seluruh Indonesia (filter spesialisasi, kota, tanggal, kata kunci, urutkan berdasarkan rating/biaya, pagination)
- Lihat grid slot ketersediaan secara real-time (hijau = tersedia, abu = terisi/lewat, teal = dipilih) dengan proteksi anti *double-booking* (unique compound index + transaksi MongoDB)
- Unggah dokumen medis (PDF/JPG/PNG, maks 5 MB) yang hanya dapat diakses pasien terkait, dokter terkait, dan admin
- Dashboard pasien: kartu **Janji Temu Berikutnya** + hitung mundur (*countdown*), timeline riwayat, panel dokumen medis, dan lonceng notifikasi
- Batalkan atau jadwalkan ulang janji temu, lihat catatan kunjungan (`visitNote`: diagnosis, resep, saran, tanggal kontrol), dan beri ulasan bintang 1–5 setelah kunjungan selesai
- Daftar menjadi dokter beserta unggah file STR/lisensi

**Dokter**
- Ringkasan hari ini, antrean persetujuan/penolakan 1 klik, dan kalender mingguan 7 hari ke depan
- Pengisian catatan kunjungan terstruktur (`diagnosis`, `prescription`, `advice`, `followUpDate`)
- Edit profil & jadwal praktik (`timings`, `slotMinutes`, biaya, bio, kota) dengan field ter-whitelist

**Admin**
- Statistik platform lengkap + grafik interaktif (Recharts: tren janji temu 30 hari, distribusi status, spesialisasi terpopuler)
- Verifikasi pengajuan dokter dengan pratinjau file STR/lisensi terproteksi
- Pantau seluruh pengguna dan seluruh janji temu

**Keamanan & Notifikasi**
- RBAC (`requireRole('admin' | 'doctor' | 'user')`), `helmet`, rate limiting pada `/login` & `/register`, validasi input `zod`, proteksi *mass assignment*, unduhan file terproteksi
- Notifikasi in-app otomatis + email via `nodemailer` (mendukung mode `mock` atau `smtp`)

## Tech Stack

| Lapisan | Teknologi |
|---|---|
| Frontend | React 18, Vite, React Router 6, Tailwind CSS, Recharts, Lucide Icons |
| Backend | Node.js, Express 4, Mongoose 8, Zod, Multer, JWT, bcryptjs, Helmet, Nodemailer |
| Database | MongoDB |

## Menjalankan Proyek

### 1. Backend (`server/`)
```bash
cd server
npm install
cp .env.example .env       # sesuaikan MONGO_URI, JWT_KEY, dll.
npm run migrate            # opsional: migrasi data skema lama
npm run seed               # membuat 1 admin, 25 dokter, 40 pasien, 120 janji temu
npm run dev                # http://localhost:8001
```

### 2. Frontend (`client/`)
```bash
cd client
npm install
cp .env.example .env       # VITE_API_URL=http://localhost:8001/api
npm run dev                # http://localhost:5173
```

## Akun Demo (Setelah `npm run seed`)

| Peran | Email | Kata Sandi |
|---|---|---|
| **Admin** | `admin@mediconnect.com` | `Admin@12345` (atau `ADMIN_PASSWORD` di `.env`) |
| **Pasien (Demo)** | `patient@mediconnect.com` | `Demo@12345` |
| **Pasien Lain** | `pasien02@mediconnect.com` s.d. `pasien40@mediconnect.com` | `Demo@12345` |
| **Dokter (Approved)** | `anita@mediconnect.com`, `hendra@mediconnect.com`, `siti.rahma@mediconnect.com`, `bambang@mediconnect.com`, `rizky.maulana@mediconnect.com`, `agus.santoso@mediconnect.com`, `sri.mulyani@mediconnect.com`, `reza.nasution@mediconnect.com` | `Demo@12345` |
| **Dokter (Pending)** | `taufik.harahap@mediconnect.com`, `melati.s@mediconnect.com`, `yoga.ramadhan@mediconnect.com` | `Demo@12345` |

## Ringkasan Endpoint API (`/api`)

- **`/user`**:
  - `POST /register`, `POST /login` (rate-limited, validasi Zod)
  - `GET /me`, `GET /documents`, `POST /notifications/read`, `DELETE /notifications`
  - `GET /getalldoctorsu` (filter `specialization`, `city`, `date`, `search`, `sort=rating|fees`, `page`, `limit`) & `GET /doctors` (kompatibilitas lama)
  - `GET /slots?doctorId=&date=`
  - `POST /appointments` (transaksi + unique index anti double booking), `GET /appointments`
  - `PATCH /appointments/:id/cancel`, `PATCH /appointments/:id/reschedule`, `POST /appointments/:id/review`
  - `GET /appointments/:id/document` (terproteksi)
  - `GET /doctor-application`, `POST /apply-doctor` (multipart `licenseFile`)
- **`/doctor`**:
  - `GET /:id/slots?date=` (slot tersedia/terisi dari `timings`)
  - `GET /:id/license` (terproteksi: dokter pemilik atau admin)
  - `GET /dashboard`, `GET /profile`, `PUT /profile`, `GET /appointments`, `POST /appointments/status`, `POST /appointments/notes`
- **`/admin`**:
  - `GET /stats` (total user/dokter, 30 hari per hari, distribusi status, spesialisasi terpopuler)
  - `GET /users`, `GET /doctors`, `GET /doctors/:id/license`, `PATCH /doctors/:id/status`, `GET /appointments`
