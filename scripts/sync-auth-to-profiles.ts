#!/usr/bin/env tsx
/**
 * PANENKU - Sync Auth Users to Profiles
 * Script untuk memeriksa dan sinkronisasi user dari auth.users ke profiles
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import ws from 'ws';

const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  bright: '\x1b[1m',
};

function log(message: string, color: string = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

async function main() {
  log('\n🔄 Sinkronisasi Auth Users → Profiles\n', colors.cyan + colors.bright);

  // Load .env
  const envPath = path.join(process.cwd(), '.env');
  const envContent = fs.readFileSync(envPath, 'utf-8');
  const envVars: Record<string, string> = {};

  envContent.split('\n').forEach((line) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...valueParts] = trimmed.split('=');
      if (key && valueParts.length > 0) {
        let value = valueParts.join('=').trim();
        if ((value.startsWith('"') && value.endsWith('"')) || 
            (value.startsWith("'") && value.endsWith("'"))) {
          value = value.slice(1, -1);
        }
        envVars[key.trim()] = value;
      }
    }
  });

  const supabaseUrl = envVars['VITE_SUPABASE_URL'];
  const supabaseKey = envVars['VITE_SUPABASE_ANON_KEY'];

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false },
    global: { fetch: fetch as any },
    realtime: { transport: ws as any },
  });

  log('📊 Memeriksa user di auth.users vs profiles...\n', colors.cyan);

  // Cek semua user di profiles
  const { data: profiles, error: profError } = await supabase
    .from('profiles')
    .select('id, email');

  if (profError) {
    log(`❌ Error membaca profiles: ${profError.message}`, colors.red);
    process.exit(1);
  }

  const profileIds = new Set(profiles?.map(p => p.id) || []);
  log(`✅ Ditemukan ${profiles?.length || 0} user di tabel profiles`, colors.green);

  // Karena kita tidak bisa query auth.users langsung dengan anon key,
  // kita akan coba cara lain: manual insert berdasarkan email yang disebutkan
  
  log('\n📧 Mencari user dengan email: mawlafazel@gmail.com', colors.yellow);
  
  // Cek apakah email ini ada di profiles
  const { data: existingProfile } = await supabase
    .from('profiles')
    .select('*')
    .eq('email', 'mawlafazel@gmail.com')
    .maybeSingle();

  if (existingProfile) {
    log('✅ Email sudah ada di profiles!', colors.green);
    log(`   Nama: ${existingProfile.name}`, colors.reset);
    log(`   Role: ${existingProfile.role}`, colors.reset);
  } else {
    log('❌ Email TIDAK ditemukan di profiles', colors.red);
    log('\n📋 Kemungkinan masalah:', colors.yellow);
    log('  1. User belum confirm email (jika email confirmation aktif)', colors.yellow);
    log('  2. Trigger handle_new_user() tidak berjalan', colors.yellow);
    log('  3. Registrasi gagal di backend', colors.yellow);
    log('  4. Error saat insert ke profiles (RLS policy?)', colors.yellow);
  }

  log('\n🔧 SOLUSI:\n', colors.cyan + colors.bright);
  
  log('1️⃣  Jalankan SQL ini di Supabase SQL Editor untuk sinkronisasi SEMUA user:', colors.yellow);
  log('\n---SQL START---', colors.cyan);
  log(`
-- Sinkronisasi semua user dari auth.users ke profiles
INSERT INTO public.profiles (id, email, name, role, phone, location)
SELECT 
    id,
    email,
    COALESCE(raw_user_meta_data->>'name', split_part(email, '@', 1)) as name,
    COALESCE(raw_user_meta_data->>'role', 'pembeli') as role,
    raw_user_meta_data->>'phone' as phone,
    raw_user_meta_data->>'location' as location
FROM auth.users
ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    name = COALESCE(EXCLUDED.name, public.profiles.name),
    role = COALESCE(EXCLUDED.role, public.profiles.role),
    phone = COALESCE(EXCLUDED.phone, public.profiles.phone),
    location = COALESCE(EXCLUDED.location, public.profiles.location);
`, colors.reset);
  log('---SQL END---\n', colors.cyan);

  log('2️⃣  Atau, coba registrasi ulang dengan email berbeda untuk test', colors.yellow);
  log('     Contoh: test123@gmail.com\n', colors.cyan);

  log('3️⃣  Pastikan email confirmation NONAKTIF untuk testing:', colors.yellow);
  log('     Supabase Dashboard → Authentication → Providers → Email', colors.cyan);
  log('     Matikan toggle "Confirm email"\n', colors.reset);

  log('4️⃣  Cek Browser Console (F12) saat registrasi untuk melihat error\n', colors.yellow);
}

main().catch((err) => {
  console.error(`\n❌ Error: ${err.message}\n`);
  process.exit(1);
});
