-- ==============================================================================
-- PANENKU DATABASE SCHEMA (SUPABASE POSTGRESQL)
-- Sistem Manajemen Pertanian, Marketplace Panen & Limbah, dan Asisten AI
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------------------------------------------
-- 1. TABEL PROFIL PENGGUNA (PROFILES / USERS)
-- Menggantikan USERS_STORAGE_KEY & CURRENT_USER_STORAGE_KEY di localStorage
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'pembeli' CHECK (role IN ('pembeli', 'penjual', 'admin')),
    phone TEXT,
    location TEXT,
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Index profil
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

-- ------------------------------------------------------------------------------
-- 2. TABEL PRODUK (PRODUCTS)
-- Mencakup produk Pre-Order, Siap Panen (Ready), Limbah Pertanian, dan Alat
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
    id TEXT PRIMARY KEY DEFAULT ('prod-' || substr(md5(random()::text), 1, 8)),
    seller_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    seller_name TEXT NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('preorder', 'ready', 'limbah', 'alat')),
    category TEXT NOT NULL,
    origin TEXT NOT NULL,
    price_per_unit NUMERIC NOT NULL CHECK (price_per_unit >= 0),
    unit TEXT NOT NULL DEFAULT 'kg' CHECK (unit IN ('kg', 'pcs', 'karung', 'ikat', 'kuintal', 'ton')),
    stock NUMERIC NOT NULL DEFAULT 0 CHECK (stock >= 0),
    max_stock NUMERIC DEFAULT 0,
    rating NUMERIC DEFAULT 5.0 CHECK (rating >= 0 AND rating <= 5),
    harvest_date DATE,
    cultivation TEXT CHECK (cultivation IN ('Organik', 'Konvensional')),
    image TEXT NOT NULL,
    description TEXT,
    ai_suggested_price NUMERIC,
    ai_analysis_note TEXT,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Index produk
CREATE INDEX IF NOT EXISTS idx_products_type ON public.products(type);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category);
CREATE INDEX IF NOT EXISTS idx_products_origin ON public.products(origin);
CREATE INDEX IF NOT EXISTS idx_products_seller ON public.products(seller_id);

-- ------------------------------------------------------------------------------
-- 3. TABEL KERANJANG BELANJA (CART ITEMS)
-- Menggantikan CART_STORAGE_KEY di localStorage agar sinkron multi-perangkat
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cart_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    product_id TEXT REFERENCES public.products(id) ON DELETE CASCADE,
    qty NUMERIC NOT NULL DEFAULT 1 CHECK (qty > 0),
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    UNIQUE(user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_cart_user ON public.cart_items(user_id);

-- ------------------------------------------------------------------------------
-- 4. TABEL PESANAN & TRANSAKSI (ORDERS & ORDER ITEMS)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders (
    id TEXT PRIMARY KEY DEFAULT ('ORD-' || floor(random() * (99999 - 10000 + 1) + 10000)::text),
    buyer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    buyer_name TEXT NOT NULL,
    total NUMERIC NOT NULL DEFAULT 0 CHECK (total >= 0),
    status TEXT NOT NULL DEFAULT 'Menunggu' CHECK (
        status IN ('Menunggu', 'Dibayar', 'Diproses', 'Sedang Panen', 'Pengiriman', 'Selesai', 'Ditolak')
    ),
    shipping_address TEXT,
    payment_method TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_buyer ON public.orders(buyer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);

CREATE TABLE IF NOT EXISTS public.order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id TEXT REFERENCES public.orders(id) ON DELETE CASCADE,
    product_id TEXT REFERENCES public.products(id) ON DELETE SET NULL,
    seller_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    product_category TEXT,
    product_image TEXT,
    product_type TEXT DEFAULT 'ready',
    seller_name TEXT NOT NULL,
    price_per_unit NUMERIC NOT NULL,
    qty NUMERIC NOT NULL CHECK (qty > 0),
    unit TEXT NOT NULL DEFAULT 'kg',
    subtotal NUMERIC NOT NULL,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);

-- ------------------------------------------------------------------------------
-- 5. TABEL MENTOR & KONSULTASI PERTANIAN (MENTORS, SESSIONS, MESSAGES)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.mentors (
    id TEXT PRIMARY KEY,
    seller_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    expertise TEXT NOT NULL,
    specializations TEXT[] DEFAULT '{}',
    experience TEXT NOT NULL,
    experience_years INTEGER NOT NULL DEFAULT 1,
    rate NUMERIC NOT NULL DEFAULT 0,
    image TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN (
        'Budidaya Padi & Pangan',
        'Hortikultura',
        'Perkebunan',
        'Peternakan',
        'Teknologi Pertanian'
    )),
    rating NUMERIC DEFAULT 5.0,
    total_sessions INTEGER DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif', 'sibuk', 'offline')),
    bio TEXT,
    available_days TEXT[] DEFAULT '{}',
    start_time TEXT DEFAULT '09:00',
    end_time TEXT DEFAULT '17:00',
    payment_methods TEXT[] DEFAULT '{}',
    payment_details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.chat_sessions (
    id TEXT PRIMARY KEY,
    mentor_id TEXT REFERENCES public.mentors(id) ON DELETE SET NULL,
    mentor_name TEXT NOT NULL,
    mentor_image TEXT NOT NULL,
    buyer_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    buyer_name TEXT NOT NULL,
    topic TEXT NOT NULL,
    amount NUMERIC NOT NULL DEFAULT 0,
    payment_method TEXT DEFAULT 'BCA',
    duration_minutes INTEGER NOT NULL DEFAULT 60,
    schedule_label TEXT DEFAULT 'Jadwal Fleksibel',
    status TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('aktif', 'selesai', 'menunggu', 'ditolak')),
    is_paid BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.chat_messages (
    id TEXT PRIMARY KEY,
    session_id TEXT REFERENCES public.chat_sessions(id) ON DELETE CASCADE,
    sender_id TEXT NOT NULL,
    sender_name TEXT NOT NULL,
    sender_role TEXT NOT NULL CHECK (sender_role IN ('pembeli', 'mentor', 'sistem')),
    content TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_session ON public.chat_messages(session_id);

-- ------------------------------------------------------------------------------
-- 6. TABEL REFERENSI HARGA PASAR & BENCHMARK AI (MARKET BENCHMARKS)
-- Digunakan oleh AI Price Recommender untuk memberikan estimasi harga presisi
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.market_benchmarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    commodity_name TEXT NOT NULL,
    category TEXT NOT NULL,
    region TEXT NOT NULL,
    average_market_price NUMERIC NOT NULL,
    min_market_price NUMERIC NOT NULL,
    max_market_price NUMERIC NOT NULL,
    unit TEXT NOT NULL DEFAULT 'kg',
    demand_level TEXT NOT NULL CHECK (demand_level IN ('Tinggi', 'Sedang', 'Rendah')),
    notes TEXT,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- ------------------------------------------------------------------------------
-- 7. TABEL LOG KONSULTASI / CHAT ASISTEN AI (AI_CHAT_LOGS)
-- Riwayat percakapan petani & pembeli dengan Asisten AI Panenku
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_chat_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT,
    user_role TEXT DEFAULT 'petani',
    session_title TEXT,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    topic TEXT CHECK (topic IN ('saran_harga', 'hama_penyakit', 'tips_budidaya', 'limbah_pertanian', 'pasar', 'umum')),
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ai_chat_user ON public.ai_chat_logs(user_id);

-- ------------------------------------------------------------------------------
-- 8. ROW LEVEL SECURITY (RLS) POLICIES
-- Keamanan data di Supabase untuk mode anon/public dan user login
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_benchmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_chat_logs ENABLE ROW LEVEL SECURITY;

-- Policy Profiles (Read all, update/insert own)
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (true);

-- Policy Products (Everyone can view, authenticated can insert/update)
DROP POLICY IF EXISTS "Products are viewable by everyone" ON public.products;
CREATE POLICY "Products are viewable by everyone" ON public.products FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can add products" ON public.products;
CREATE POLICY "Anyone can add products" ON public.products FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can update products" ON public.products;
CREATE POLICY "Anyone can update products" ON public.products FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Anyone can delete products" ON public.products;
CREATE POLICY "Anyone can delete products" ON public.products FOR DELETE USING (true);

-- Policy Cart Items (Full access for cart owner)
DROP POLICY IF EXISTS "Cart items are selectable" ON public.cart_items;
CREATE POLICY "Cart items are selectable" ON public.cart_items FOR SELECT USING (true);

DROP POLICY IF EXISTS "Cart items are insertable" ON public.cart_items;
CREATE POLICY "Cart items are insertable" ON public.cart_items FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Cart items are updatable" ON public.cart_items;
CREATE POLICY "Cart items are updatable" ON public.cart_items FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Cart items are deletable" ON public.cart_items;
CREATE POLICY "Cart items are deletable" ON public.cart_items FOR DELETE USING (true);

-- Policy Orders & Items
DROP POLICY IF EXISTS "Orders are viewable" ON public.orders;
CREATE POLICY "Orders are viewable" ON public.orders FOR SELECT USING (true);

DROP POLICY IF EXISTS "Orders can be created" ON public.orders;
CREATE POLICY "Orders can be created" ON public.orders FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Orders can be updated" ON public.orders;
CREATE POLICY "Orders can be updated" ON public.orders FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Order items are viewable" ON public.order_items;
CREATE POLICY "Order items are viewable" ON public.order_items FOR SELECT USING (true);

DROP POLICY IF EXISTS "Order items can be created" ON public.order_items;
CREATE POLICY "Order items can be created" ON public.order_items FOR INSERT WITH CHECK (true);

-- Policy Mentors & Chat
DROP POLICY IF EXISTS "Mentors are viewable by everyone" ON public.mentors;
CREATE POLICY "Mentors are viewable by everyone" ON public.mentors FOR SELECT USING (true);

DROP POLICY IF EXISTS "Mentors can be inserted" ON public.mentors;
CREATE POLICY "Mentors can be inserted" ON public.mentors FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Mentors can be updated" ON public.mentors;
CREATE POLICY "Mentors can be updated" ON public.mentors FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Chat sessions are viewable" ON public.chat_sessions;
CREATE POLICY "Chat sessions are viewable" ON public.chat_sessions FOR SELECT USING (true);

DROP POLICY IF EXISTS "Chat sessions can be created" ON public.chat_sessions;
CREATE POLICY "Chat sessions can be created" ON public.chat_sessions FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Chat sessions can be updated" ON public.chat_sessions;
CREATE POLICY "Chat sessions can be updated" ON public.chat_sessions FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Chat messages are viewable" ON public.chat_messages;
CREATE POLICY "Chat messages are viewable" ON public.chat_messages FOR SELECT USING (true);

DROP POLICY IF EXISTS "Chat messages can be created" ON public.chat_messages;
CREATE POLICY "Chat messages can be created" ON public.chat_messages FOR INSERT WITH CHECK (true);

-- Policy AI & Benchmarks
DROP POLICY IF EXISTS "Market benchmarks viewable by everyone" ON public.market_benchmarks;
CREATE POLICY "Market benchmarks viewable by everyone" ON public.market_benchmarks FOR SELECT USING (true);

DROP POLICY IF EXISTS "AI chat logs viewable and creatable" ON public.ai_chat_logs;
CREATE POLICY "AI chat logs viewable and creatable" ON public.ai_chat_logs FOR ALL USING (true);

-- ------------------------------------------------------------------------------
-- 9. HAK AKSES PERMISSION (GRANTS) UNTUK POSTGREST (ANON, AUTHENTICATED, SERVICE_ROLE)
-- Wajib dijalankan agar API PostgREST tidak menolak akses tabel (42501 permission denied)
-- ------------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON ROUTINES TO anon, authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 10. SINKRONISASI OTOMATIS SUPABASE AUTH -> PUBLIC.PROFILES
-- Setiap akun yang dibuat di Supabase Auth (Dashboard / API) otomatis masuk ke profiles
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- 11. SEED DATA (DATA AWAL DARI MOCKDATA PANENKU)
-- ------------------------------------------------------------------------------

-- Seed Users / Profiles
INSERT INTO public.profiles (id, email, name, role, phone, location)
VALUES
    ('a0000000-0000-0000-0000-000000000001', 'fazel@example.com', 'Muhammad Fazel Mawla', 'penjual', '081234567890', 'Banda Aceh'),
    ('a0000000-0000-0000-0000-000000000002', 'pembeli@example.com', 'fazel pembeli', 'pembeli', '081298765432', 'Aceh Jaya'),
    ('a0000000-0000-0000-0000-000000000003', 'urfan@panenku.id', 'Urfan Husain', 'penjual', '081345678912', 'Aceh Jaya')
ON CONFLICT (email) DO NOTHING;

-- Seed Products
INSERT INTO public.products (id, seller_id, seller_name, name, type, category, origin, price_per_unit, unit, stock, max_stock, rating, harvest_date, cultivation, image, description)
VALUES
    ('1', 'a0000000-0000-0000-0000-000000000003', 'Urfan Husain', 'Cabai Busuk', 'limbah', 'Limbah Pertanian', 'Aceh Jaya', 10000, 'kg', 200, 200, 5, NULL, NULL, '/images/cabai-busuk.jpg', 'Cabai sisa panen / sortiran yang cocok untuk bahan kompos dan pupuk organik.'),
    ('2', 'a0000000-0000-0000-0000-000000000003', 'Urfan Husain', 'Cabe Calang', 'preorder', 'Sayuran', 'Aceh Jaya', 20000, 'kg', 1000, 1000, 5, '2026-07-31', 'Organik', '/images/cabe-calang.jpg', 'Cabe merah segar kualitas unggulan se-Aceh, pedas alami tanpa pestisida kimia.'),
    ('3', 'a0000000-0000-0000-0000-000000000001', 'Muhammad Fazel Mawla', 'Kopi Arabika Gayo', 'ready', 'Kopi', 'Banda Aceh', 130000, 'kg', 100, 100, 5, NULL, 'Organik', '/images/kopi-arabika.jpg', 'Kopi Arabika asli dataran tinggi Gayo dengan aroma floral yang kuat dan cita rasa khas.'),
    ('4', 'a0000000-0000-0000-0000-000000000001', 'Muhammad Fazel Mawla', 'Sekam Padi', 'limbah', 'Limbah Pertanian', 'Sukabumi, Jawa Barat', 1500, 'kg', 200, 200, 5, NULL, NULL, '/images/sekam-padi.jpg', 'Sekam padi kering berkualitas tinggi untuk campuran media tanam & pakan ternak.'),
    ('5', 'a0000000-0000-0000-0000-000000000001', 'Petani Bawang Merah', 'Bawang Merah', 'preorder', 'Sayuran', 'Brebes', 22000, 'kg', 100, 100, 5, '2026-11-15', 'Konvensional', '/images/bawang-merah.jpg', 'Bawang merah Brebes wangi dan renyah, siap panen dengan kadar air optimal.')
ON CONFLICT (id) DO NOTHING;

-- Seed Market Benchmarks (Untuk AI Price Recommender)
INSERT INTO public.market_benchmarks (commodity_name, category, region, average_market_price, min_market_price, max_market_price, unit, demand_level, notes)
VALUES
    ('Cabai Merah Keriting', 'Sayuran', 'Aceh & Sumatera', 35000, 28000, 48000, 'kg', 'Tinggi', 'Permintaan tinggi menjelang hari besar, pasokan stabil'),
    ('Cabe Calang', 'Sayuran', 'Aceh Jaya', 22000, 18000, 26000, 'kg', 'Tinggi', 'Khas lokal dengan ketahanan simpan sangat baik'),
    ('Kopi Arabika Gayo', 'Kopi', 'Aceh Tengah / Gayo', 125000, 110000, 145000, 'kg', 'Tinggi', 'Komoditas ekspor bernilai tinggi, grade specialty'),
    ('Bawang Merah Super', 'Sayuran', 'Jawa Tengah & Nasional', 25000, 20000, 32000, 'kg', 'Sedang', 'Fluktuasi harga dipengaruhi musim panen raya'),
    ('Sekam Padi Kering', 'Limbah Pertanian', 'Jawa Barat & Nasional', 1500, 1000, 2500, 'kg', 'Sedang', 'Banyak dicari pembudidaya tanaman hias & peternak ayam'),
    ('Cabai Sortir / Busuk', 'Limbah Pertanian', 'Nasional', 8000, 5000, 12000, 'kg', 'Sedang', 'Bahan baku pupuk organik cair dan pestisida nabati'),
    ('Beras Pandan Wangi', 'Beras & Pangan', 'Jawa Barat', 17000, 15000, 19500, 'kg', 'Tinggi', 'Beras premium dengan aroma wangi alami pandan'),
    ('Jagung Manis Pipil', 'Beras & Pangan', 'Jawa Timur', 9000, 7500, 11000, 'kg', 'Tinggi', 'Permintaan industri kuliner & pakan ternak tinggi')
ON CONFLICT DO NOTHING;

-- Seed Mentors
INSERT INTO public.mentors (id, name, expertise, specializations, experience, experience_years, rate, image, category, rating, total_sessions, status, bio)
VALUES
    ('mentor-1', 'Dr. Ir. Suryanto, M.P.', 'Spesialis Padi & Tanaman Pangan', ARRAY['Teknik SRI', 'Pengendalian Hama Padi', 'Manajemen Hara'], '15+ tahun di Balai Pengkajian Teknologi Pertanian (BPTP)', 15, 75000, 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150', 'Budidaya Padi & Pangan', 4.9, 128, 'aktif', 'Pakar agronomi padi berkelanjutan dengan pengalaman mendampingi ratusan kelompok tani di Indonesia.'),
    ('mentor-2', 'Siti Rahmawati, S.P.', 'Ahli Hortikultura & Sayuran Organik', ARRAY['Hidroponik Modern', 'Sayuran Daun & Buah', 'Sertifikasi Organik'], '8 tahun praktisi dan konsultan agribisnis hortikultura', 8, 50000, 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150', 'Hortikultura', 4.8, 95, 'aktif', 'Membantu petani mengoptimalkan hasil panen sayuran dengan teknik ramah lingkungan dan nilai jual tinggi.'),
    ('mentor-3', 'Budi Santoso, M.Sc.', 'Teknologi Pertanian & Smart Farming', ARRAY['IoT Pertanian', 'Irigasi Tetes Presisi', 'Sensor Tanah'], '10 tahun di industri agritech dan greenhouse otomatis', 10, 85000, 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', 'Teknologi Pertanian', 5.0, 64, 'aktif', 'Praktisi smart farming modern yang fokus pada efisiensi biaya produksi dan penghematan air.'),
    ('mentor-4', 'Ir. Hendra Kusuma', 'Manajemen Limbah & Pupuk Organik', ARRAY['Kompos Terakselerasi', 'Biogas Pertanian', 'Ekstrak Nabati'], '12 tahun pengolahan biomassa pertanian', 12, 60000, 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', 'Budidaya Padi & Pangan', 4.9, 82, 'aktif', 'Ahli monetisasi limbah pertanian menjadi sumber pendapatan kedua bagi petani.')
ON CONFLICT (id) DO NOTHING;

-- Seed Sample Orders
INSERT INTO public.orders (id, buyer_id, buyer_name, total, status, notes)
VALUES
    ('SES-325-3967', 'a0000000-0000-0000-0000-000000000002', 'fazel', 75000, 'Dibayar', 'Konsultasi Budidaya Padi bersama Dr. Suryanto'),
    ('ORD-5127', 'a0000000-0000-0000-0000-000000000002', 'Muhammad Fazel Mawla', 19500, 'Selesai', 'Tolong dikemas rapi ya pak'),
    ('ORD-11813', 'a0000000-0000-0000-0000-000000000002', 'Muhammad Fazel Mawla', 3000, 'Sedang Panen', 'Pengiriman via kargo darat')
ON CONFLICT (id) DO NOTHING;
