# 🗄️ PANENKU - Panduan Setup Database Supabase

Panduan lengkap untuk menghubungkan aplikasi Panenku dengan database Supabase.

---

## 📋 Prerequisite

1. **Akun Supabase** - Daftar gratis di [supabase.com](https://supabase.com)
2. **Project Supabase** - Buat project baru di Supabase Dashboard
3. **Node.js & npm** - Pastikan sudah terinstall

---

## 🚀 Langkah Setup (5 Menit)

### **Step 1: Dapatkan Kredensial Supabase**

1. Buka [Supabase Dashboard](https://app.supabase.com)
2. Pilih project Anda (atau buat baru)
3. Pergi ke **Settings** → **API**
4. Salin dua nilai ini:
   - **Project URL** (contoh: `https://xxxxx.supabase.co`)
   - **anon public** key (token panjang yang dimulai dengan `eyJh...`)

---

### **Step 2: Konfigurasi Environment Variables**

1. **Salin file template:**
   ```bash
   cp .env.example .env
   ```

2. **Edit file `.env`** dan isi dengan kredensial Supabase Anda:
   ```env
   VITE_SUPABASE_URL=https://xxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   ```

3. **Simpan file** dan pastikan tidak di-commit ke git (sudah ada di `.gitignore`)

---

### **Step 3: Jalankan Schema SQL di Supabase**

#### **Opsi A: Via SQL Editor (Recommended)** ✅

1. Buka Supabase Dashboard → **SQL Editor**
2. Klik **"New Query"**
3. Buka file `supabase/schema.sql` di project ini
4. **Salin SELURUH isi** file tersebut
5. **Paste** ke SQL Editor
6. Klik **"Run"** (atau tekan `Ctrl/Cmd + Enter`)
7. Tunggu sampai selesai (biasanya 5-10 detik)

#### **Opsi B: Via Supabase CLI**

```bash
# Install Supabase CLI
npm install -g supabase

# Login ke Supabase
supabase login

# Link ke project
supabase link --project-ref your-project-ref

# Reset database dan apply schema
supabase db reset
```

---

### **Step 4: Verifikasi Setup**

Jalankan script checker otomatis:

```bash
npm install
npm run db:check
```

Script ini akan memeriksa:
- ✅ Environment variables sudah benar
- ✅ Koneksi ke Supabase berhasil
- ✅ Semua tabel sudah dibuat
- ✅ Fungsi registrasi berfungsi

**Output yang diharapkan:**
```
✅ .env file ditemukan
✅ VITE_SUPABASE_URL: https://xxxxx.supabase.co...
✅ VITE_SUPABASE_ANON_KEY: eyJhbGci...
✅ Koneksi ke Supabase berhasil!
✅ Tabel "profiles" ditemukan
✅ Semua tabel utama ditemukan!
✅ Setup Supabase LENGKAP dan SIAP DIGUNAKAN!
```

---

### **Step 5: (Opsional) Nonaktifkan Email Confirmation**

Untuk **testing/development**, Anda bisa menonaktifkan konfirmasi email:

1. Buka Supabase Dashboard → **Authentication** → **Providers**
2. Klik **Email**
3. **Matikan** toggle **"Confirm email"**
4. Klik **Save**

> ⚠️ **Catatan**: Untuk production, sebaiknya email confirmation tetap **aktif** untuk keamanan.

---

## 🧪 Testing

### **1. Jalankan Development Server**

```bash
npm run dev
```

### **2. Buka Halaman Registrasi**

Buka browser dan kunjungi: `http://localhost:5173/daftar`

### **3. Daftar Akun Baru**

- Isi form registrasi dengan data test
- Klik "DAFTAR SEKARANG"
- Jika berhasil, Anda akan diarahkan ke dashboard

### **4. Verifikasi di Supabase Dashboard**

**Cek Authentication:**
1. Buka **Authentication** → **Users**
2. User baru harus muncul di list

**Cek Database:**
1. Buka **Table Editor** → **profiles**
2. Data profil user baru harus tersimpan

---

## 🔍 Troubleshooting

### ❌ Error: "relation public.profiles does not exist"

**Penyebab:** Tabel belum dibuat di database

**Solusi:**
1. Jalankan schema SQL di Supabase SQL Editor
2. Pastikan query berhasil (tidak ada error)
3. Refresh Table Editor untuk melihat tabel baru

---

### ❌ Error: "permission denied for table profiles"

**Penyebab:** RLS policies atau grants belum dijalankan

**Solusi:**
1. Pastikan **seluruh** isi `schema.sql` sudah dijalankan
2. Khususnya bagian `GRANT` dan `CREATE POLICY`
3. Atau nonaktifkan RLS sementara untuk testing:
   ```sql
   ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
   ```

---

### ❌ Error: "Email not confirmed"

**Penyebab:** Email confirmation aktif di Supabase

**Solusi:**
- **Opsi 1 (Testing):** Nonaktifkan email confirmation (lihat Step 5)
- **Opsi 2 (Production):** Periksa inbox email untuk link konfirmasi
- **Opsi 3:** Setup email template di Supabase Auth Settings

---

### ❌ Error: "Invalid API key"

**Penyebab:** Environment variables salah atau belum di-load

**Solusi:**
1. Periksa file `.env` sudah ada di root project
2. Pastikan kredensial benar (copy-paste ulang dari Supabase Dashboard)
3. Restart development server (`npm run dev`)

---

### ⚠️ User terdaftar di Auth tapi tidak masuk ke tabel `profiles`

**Penyebab:** Trigger `handle_new_user()` tidak aktif

**Solusi:**
1. Periksa di SQL Editor apakah trigger sudah ada:
   ```sql
   SELECT * FROM information_schema.triggers 
   WHERE trigger_name = 'on_auth_user_created';
   ```
2. Jika tidak ada, jalankan bagian ini dari `schema.sql`:
   ```sql
   CREATE OR REPLACE FUNCTION public.handle_new_user()
   RETURNS TRIGGER AS $$
   BEGIN
       INSERT INTO public.profiles (id, email, name, role, phone, location)
       VALUES (
           new.id,
           new.email,
           COALESCE(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
           COALESCE(new.raw_user_meta_data->>'role', 'pembeli'),
           new.raw_user_meta_data->>'phone',
           new.raw_user_meta_data->>'location'
       )
       ON CONFLICT (id) DO UPDATE SET
           email = EXCLUDED.email,
           name = COALESCE(EXCLUDED.name, public.profiles.name),
           role = COALESCE(EXCLUDED.role, public.profiles.role);
       RETURN NEW;
   END;
   $$ LANGUAGE plpgsql SECURITY DEFINER;

   DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
   CREATE TRIGGER on_auth_user_created
       AFTER INSERT ON auth.users
       FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
   ```

---

## 📊 Struktur Database

Tabel utama yang dibuat oleh `schema.sql`:

| Tabel | Deskripsi |
|-------|-----------|
| `profiles` | Data profil pengguna (pembeli & penjual) |
| `products` | Produk pertanian (pre-order, ready, limbah, alat) |
| `cart_items` | Keranjang belanja |
| `orders` | Pesanan transaksi |
| `order_items` | Detail item pesanan |
| `mentors` | Data mentor pertanian |
| `chat_sessions` | Sesi konsultasi dengan mentor |
| `chat_messages` | Pesan konsultasi |
| `market_benchmarks` | Benchmark harga pasar untuk AI |
| `ai_chat_logs` | Log percakapan dengan AI chatbot |

---

## 🔐 Keamanan (RLS Policies)

Schema sudah dilengkapi dengan **Row Level Security** untuk:
- ✅ Public dapat membaca profiles, products, mentors
- ✅ User hanya bisa update profil sendiri
- ✅ User hanya bisa akses cart dan orders sendiri
- ✅ Semua tabel dilindungi RLS policies

Untuk melihat policies:
```sql
SELECT * FROM pg_policies WHERE tablename IN ('profiles', 'products', 'cart_items');
```

---

## 🎯 Best Practices

### **Development:**
- ✅ Gunakan anon key
- ✅ Nonaktifkan email confirmation
- ✅ Enable RLS untuk testing security

### **Production:**
- ✅ Aktifkan email confirmation
- ✅ Setup custom email templates
- ✅ Gunakan environment variables yang terpisah
- ✅ Monitor logs di Supabase Dashboard
- ✅ Setup rate limiting di API Gateway

---

## 📞 Bantuan Lebih Lanjut

Jika masih mengalami masalah:

1. **Jalankan checker:** `npm run db:check`
2. **Periksa logs:** Browser Console (F12) → Console tab
3. **Periksa Network:** Browser DevTools → Network tab
4. **Dokumentasi Supabase:** [docs.supabase.com](https://supabase.com/docs)
5. **Community:** [github.com/supabase/supabase/discussions](https://github.com/supabase/supabase/discussions)

---

## ✅ Checklist Lengkap

Sebelum mulai development, pastikan:

- [ ] Akun Supabase sudah dibuat
- [ ] Project Supabase sudah dibuat
- [ ] File `.env` sudah dikonfigurasi dengan benar
- [ ] Schema SQL sudah dijalankan di Supabase
- [ ] Script `npm run db:check` menunjukkan ✅ semua OK
- [ ] Email confirmation sudah dikonfigurasi (nonaktif untuk dev, aktif untuk prod)
- [ ] Test registrasi berhasil dan data masuk ke database

---

**🎉 Selamat! Database Panenku sudah siap digunakan!**

Jalankan `npm run dev` dan mulai coding! 🚀
