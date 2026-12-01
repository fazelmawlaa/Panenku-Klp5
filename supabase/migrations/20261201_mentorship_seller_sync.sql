-- Migrasi inkremental untuk menyambungkan Pengaturan & Sesi Konsultasi Penjual <-> Pembeli di Supabase
-- Jalankan di Supabase Dashboard -> SQL Editor jika tabel mentors & chat_sessions sudah dibuat sebelumnya.

ALTER TABLE public.mentors
  ADD COLUMN IF NOT EXISTS seller_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS available_days TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS start_time TEXT DEFAULT '09:00',
  ADD COLUMN IF NOT EXISTS end_time TEXT DEFAULT '17:00',
  ADD COLUMN IF NOT EXISTS payment_methods TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS payment_details JSONB DEFAULT '{}'::jsonb;

ALTER TABLE public.chat_sessions
  ADD COLUMN IF NOT EXISTS amount NUMERIC NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS payment_method TEXT DEFAULT 'BCA',
  ADD COLUMN IF NOT EXISTS duration_minutes INTEGER NOT NULL DEFAULT 60,
  ADD COLUMN IF NOT EXISTS schedule_label TEXT DEFAULT 'Jadwal Fleksibel';

ALTER TABLE public.chat_sessions
  DROP CONSTRAINT IF EXISTS chat_sessions_status_check;

ALTER TABLE public.chat_sessions
  ADD CONSTRAINT chat_sessions_status_check
  CHECK (status IN ('aktif', 'selesai', 'menunggu', 'ditolak'));

DROP POLICY IF EXISTS "Mentors can be inserted" ON public.mentors;
CREATE POLICY "Mentors can be inserted" ON public.mentors FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Mentors can be updated" ON public.mentors;
CREATE POLICY "Mentors can be updated" ON public.mentors FOR UPDATE USING (true);
