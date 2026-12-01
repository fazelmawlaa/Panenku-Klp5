# 💬 Fitur Chat Konsultasi Mentor - Panenku

## 📋 Overview

Fitur chat konsultasi memungkinkan pembeli berkomunikasi secara real-time dengan petani mentor untuk mendapatkan bimbingan tentang:
- Budidaya tanaman
- Penanganan hama & penyakit
- Teknologi pertanian modern
- Manajemen limbah pertanian
- Dan topik pertanian lainnya

---

## ✅ Fitur yang Sudah Terimplementasi

### 1. **Database Schema (Supabase)**
✅ Tabel `mentors` - Menyimpan data petani mentor
✅ Tabel `chat_sessions` - Menyimpan sesi konsultasi
✅ Tabel `chat_messages` - Menyimpan pesan chat
✅ Row Level Security (RLS) policies untuk keamanan
✅ Real-time subscriptions enabled

### 2. **Backend Service (MentorService.ts)**
✅ `fetchMentorsFromSupabase()` - Load mentors dari database
✅ `fetchSessionsByBuyerFromSupabase()` - Load chat sessions user
✅ `startSession()` - Buat sesi konsultasi baru
✅ `sendMessage()` - Kirim pesan chat
✅ Auto-save ke Supabase + localStorage fallback

### 3. **Frontend Components**
✅ `KonsultasiPage.tsx` - Halaman utama konsultasi
✅ `MentorCard.tsx` - Card untuk display mentor
✅ `ChatModal.tsx` - Interface chat dengan real-time updates
✅ `StartSessionModal.tsx` - Modal untuk mulai sesi baru

### 4. **Real-time Features**
✅ **Real-time message sync** via Supabase Realtime
✅ **Auto-scroll** ke pesan terbaru
✅ **Live mentor list updates**
✅ **Instant message delivery**

---

## 🎯 Cara Menggunakan Fitur Chat

### **Untuk Pembeli:**

1. **Browse Mentor:**
   - Buka menu **"Sesi Konsultasi"** di dashboard pembeli
   - Browse list mentor berdasarkan kategori:
     - Budidaya Padi & Pangan
     - Hortikultura
     - Perkebunan
     - Peternakan
     - Teknologi Pertanian
   - Filter berdasarkan keahlian atau spesialisasi

2. **Mulai Sesi Konsultasi:**
   - Klik tombol **"💬 Mulai Chat"** pada mentor yang dipilih
   - Modal akan muncul menampilkan:
     - Profil mentor
     - Rate konsultasi (Rp/sesi)
     - Durasi konsultasi (60 menit)
   - Masukkan **topik konsultasi** (contoh: "Budidaya Cabai Organik")
   - Klik **"Konfirmasi Sesi Konsultasi"**

3. **Chat dengan Mentor:**
   - Setelah sesi dibuat, otomatis masuk ke chat room
   - Mentor akan mengirim greeting message
   - Ketik pesan di input box dan tekan Enter atau klik tombol Send
   - Pesan terkirim **real-time** ke mentor

4. **Melihat Riwayat Chat:**
   - Klik tombol **"💬 Chat Sesi (n)"** untuk melihat semua sesi aktif
   - Sidebar kiri menampilkan list semua sesi konsultasi
   - Klik sesi untuk membuka chat history

### **Untuk Mentor:**

1. **Menerima Notifikasi Sesi Baru:**
   - Sesi baru muncul dengan status **"Menunggu"**
   - Setelah pembeli bayar, status berubah jadi **"Aktif"**

2. **Membalas Chat:**
   - Buka chat room dari sesi yang aktif
   - Ketik balasan dan kirim
   - Pesan terkirim **real-time** ke pembeli

---

## 🔧 Arsitektur Teknis

### **Data Flow:**

```
User Action (Send Message)
    ↓
MentorService.sendMessage()
    ↓
1. Update local state (instant UI)
2. Save to Supabase (chat_messages table)
    ↓
Supabase Realtime Trigger
    ↓
Push to all subscribers (mentor & pembeli)
    ↓
ChatModal receives INSERT event
    ↓
Update messages state
    ↓
UI auto-updates (new message appears)
```

### **Real-time Subscription:**

```typescript
// ChatModal.tsx - Real-time listener
const channel = supabase
  .channel(`chat-${sessionId}`)
  .on(
    "postgres_changes",
    {
      event: "INSERT",
      schema: "public",
      table: "chat_messages",
      filter: `session_id=eq.${sessionId}`,
    },
    (payload) => {
      // Handle new message
      setMessages(prev => [...prev, newMessage]);
    }
  )
  .subscribe();
```

---

## 📊 Database Schema

### **Tabel: chat_sessions**
```sql
id              TEXT PRIMARY KEY
mentor_id       TEXT REFERENCES mentors(id)
mentor_name     TEXT NOT NULL
mentor_image    TEXT NOT NULL
buyer_id        UUID REFERENCES profiles(id)
buyer_name      TEXT NOT NULL
topic           TEXT NOT NULL
amount          NUMERIC DEFAULT 0
payment_method  TEXT DEFAULT 'BCA'
duration_minutes INTEGER DEFAULT 60
status          TEXT CHECK (status IN ('aktif', 'selesai', 'menunggu', 'ditolak'))
is_paid         BOOLEAN DEFAULT false
created_at      TIMESTAMPTZ DEFAULT NOW()
updated_at      TIMESTAMPTZ DEFAULT NOW()
```

### **Tabel: chat_messages**
```sql
id              TEXT PRIMARY KEY
session_id      TEXT REFERENCES chat_sessions(id) ON DELETE CASCADE
sender_id       TEXT NOT NULL
sender_name     TEXT NOT NULL
sender_role     TEXT CHECK (sender_role IN ('pembeli', 'mentor', 'sistem'))
content         TEXT NOT NULL
is_read         BOOLEAN DEFAULT false
created_at      TIMESTAMPTZ DEFAULT NOW()
```

### **Indexes untuk Performance:**
```sql
CREATE INDEX idx_chat_messages_session ON chat_messages(session_id);
```

---

## 🧪 Testing

### **Test Scenario 1: Buat Sesi Baru**
1. Login sebagai pembeli
2. Buka halaman Konsultasi
3. Pilih mentor "Dr. Ir. Suryanto"
4. Klik "Mulai Chat"
5. Masukkan topik: "Cara mengatasi hama wereng"
6. Konfirmasi
7. ✅ Sesi baru muncul di database (`chat_sessions`)
8. ✅ Greeting message otomatis terkirim (`chat_messages`)

### **Test Scenario 2: Kirim Pesan**
1. Buka sesi chat yang sudah dibuat
2. Ketik pesan: "Pak, padi saya diserang wereng coklat. Bagaimana cara mengatasinya?"
3. Klik Send
4. ✅ Pesan muncul di UI (bubble hijau di kanan)
5. ✅ Pesan tersimpan di database
6. ✅ Mentor bisa melihat pesan secara real-time

### **Test Scenario 3: Real-time Sync**
1. Buka 2 browser/tab berbeda
2. Tab 1: Login sebagai pembeli, buka chat
3. Tab 2: Login sebagai mentor (simulasi), buka chat yang sama
4. Tab 1: Kirim pesan "Halo mentor"
5. ✅ Tab 2: Pesan muncul otomatis tanpa refresh
6. Tab 2: Balas "Halo, ada yang bisa saya bantu?"
7. ✅ Tab 1: Balasan muncul otomatis

---

## 🐛 Troubleshooting

### **Pesan tidak terkirim / tidak muncul:**
1. Cek koneksi internet
2. Cek `.env` - pastikan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` benar
3. Buka browser console (F12) - lihat error messages
4. Cek Supabase Dashboard > Table Editor > `chat_messages` - apakah data tersimpan?

### **Real-time tidak berfungsi:**
1. Pastikan Supabase Realtime enabled:
   - Buka Supabase Dashboard
   - Database > Replication
   - Pastikan `chat_messages` table di-enable untuk Realtime
2. Cek browser console untuk error subscription
3. Pastikan RLS policies allow read untuk `chat_messages`

### **Session tidak muncul di sidebar:**
1. Cek `chat_sessions` table - apakah data ada?
2. Cek `buyer_id` di session sesuai dengan current user ID
3. Reload data dengan klik tombol "💬 Chat Sesi"

---

## 🚀 Future Improvements

### **Phase 1: Enhanced Chat**
- [ ] File/image upload untuk share foto tanaman yang sakit
- [ ] Voice messages untuk konsultasi yang lebih personal
- [ ] Typing indicators ("Mentor sedang mengetik...")
- [ ] Read receipts (✓✓ biru untuk pesan dibaca)
- [ ] Emoji reactions untuk pesan

### **Phase 2: Notifications**
- [ ] Push notifications untuk pesan baru
- [ ] Email notifications untuk sesi baru
- [ ] In-app notification badges

### **Phase 3: Payment Integration**
- [ ] Payment gateway integration (Midtrans/Xendit)
- [ ] Automatic session activation setelah pembayaran berhasil
- [ ] Invoice generation

### **Phase 4: Advanced Features**
- [ ] Video call consultation
- [ ] Screen sharing untuk tutorial
- [ ] Scheduled consultation (booking)
- [ ] Rating & review setelah sesi selesai
- [ ] AI-powered auto-reply untuk FAQ

---

## 📚 Resources

- [Supabase Realtime Documentation](https://supabase.com/docs/guides/realtime)
- [PostgreSQL Row Level Security](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
- [React useEffect Hook](https://react.dev/reference/react/useEffect)

---

## 🤝 Kontribusi

Jika menemukan bug atau ingin menambahkan fitur:
1. Create issue di GitHub repository
2. Fork repository
3. Buat branch baru: `git checkout -b feature/chat-improvement`
4. Commit changes: `git commit -m "feat: add typing indicator"`
5. Push: `git push origin feature/chat-improvement`
6. Create Pull Request

---

**Dibuat oleh Tim Panenku Kelompok 5**
*Last updated: 1 Desember 2026*
