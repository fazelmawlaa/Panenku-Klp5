# 🛠️ Panenku Setup Scripts

Koleksi script helper untuk setup dan debugging koneksi database Supabase.

---

## 📦 Available Scripts

### 1. **check-supabase-setup.ts**

Memeriksa konfigurasi dan koneksi Supabase secara otomatis.

**Usage:**
```bash
npm run db:check
# atau
npx tsx scripts/check-supabase-setup.ts
```

**Apa yang diperiksa:**
- ✅ File .env ada dan terisi
- ✅ VITE_SUPABASE_URL valid
- ✅ VITE_SUPABASE_ANON_KEY valid
- ✅ Koneksi ke Supabase berhasil
- ✅ Tabel-tabel database sudah dibuat
- ✅ Test insert/delete ke tabel profiles
- ℹ️ Reminder konfigurasi Auth

**Output contoh:**
```
🚀 PANENKU - Supabase Setup Checker

============================================================
1️⃣  Memeriksa Environment Variables
============================================================
✅ .env file ditemukan
✅ VITE_SUPABASE_URL: https://xxxxx.supabase...
✅ VITE_SUPABASE_ANON_KEY: eyJhbGci...

============================================================
2️⃣  Memeriksa Koneksi ke Supabase
============================================================
✅ Koneksi ke Supabase berhasil!
✅ Tabel "profiles" ditemukan

============================================================
3️⃣  Memeriksa Struktur Database
============================================================
✅ Tabel "profiles" ✓
✅ Tabel "products" ✓
✅ Tabel "cart_items" ✓
...
✅ Semua tabel utama ditemukan!

============================================================
4️⃣  Testing Fungsi Registrasi (Simulasi)
============================================================
ℹ️  Mencoba insert profil test: test-1234567890@panenku.test
✅ Test insert berhasil!
ℹ️  Membersihkan test data...
✅ Test data dibersihkan

============================================================
📊 Ringkasan Pemeriksaan
============================================================
✅ Setup Supabase LENGKAP dan SIAP DIGUNAKAN!
```

---

### 2. **setup-database.ts**

Memberikan instruksi manual untuk menjalankan schema SQL.

**Usage:**
```bash
npm run db:setup
# atau
npx tsx scripts/setup-database.ts
```

**Catatan:**
Script ini tidak bisa execute SQL secara otomatis karena keterbatasan Supabase API (memerlukan service_role key). Script akan memberikan instruksi manual untuk copy-paste schema ke SQL Editor.

---

## 🚨 Troubleshooting

### Error: "Cannot find module 'tsx'"

**Solusi:** Install dependencies
```bash
npm install
```

### Error: ".env file tidak ditemukan"

**Solusi:** Salin .env.example
```bash
cp .env.example .env
```
Kemudian edit `.env` dan isi dengan kredensial Supabase Anda.

### Error: "Tabel 'profiles' tidak ditemukan"

**Solusi:** Jalankan schema SQL di Supabase:
1. Buka Supabase Dashboard → SQL Editor
2. Salin isi file `supabase/schema.sql`
3. Paste dan Run di SQL Editor

### Error: "permission denied for table profiles"

**Solusi:** Pastikan bagian GRANT dan RLS policies sudah dijalankan di schema.sql

---

## 📚 Dokumentasi Lengkap

Lihat [DATABASE_SETUP.md](../DATABASE_SETUP.md) untuk panduan lengkap setup database Supabase.

---

## 🎯 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Konfigurasi environment
cp .env.example .env
# Edit .env dengan kredensial Supabase Anda

# 3. Jalankan schema SQL di Supabase SQL Editor
# (Salin dari supabase/schema.sql)

# 4. Verifikasi setup
npm run db:check

# 5. Jalankan aplikasi
npm run dev
```

---

**Made with ❤️ for Panenku Project**
