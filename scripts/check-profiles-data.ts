#!/usr/bin/env tsx
/**
 * PANENKU - Check Profiles Data
 * Script untuk memeriksa apakah data user masuk ke tabel profiles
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
  log('\n🔍 Memeriksa Data di Tabel Profiles\n', colors.cyan + colors.bright);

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

  // Cek data di profiles
  log('📊 Data di tabel profiles:', colors.cyan);
  const { data: profiles, error: profError } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });

  if (profError) {
    log(`❌ Error: ${profError.message}`, colors.red);
    process.exit(1);
  }

  if (!profiles || profiles.length === 0) {
    log('❌ TIDAK ADA DATA di tabel profiles!', colors.red);
    log('\n📋 Kemungkinan masalah:', colors.yellow);
    log('  1. Trigger handle_new_user() belum aktif', colors.yellow);
    log('  2. User dibuat sebelum trigger dipasang', colors.yellow);
    log('  3. AuthService.ts tidak menjalankan upsert ke profiles', colors.yellow);
  } else {
    log(`✅ Ditemukan ${profiles.length} data:\n`, colors.green);
    profiles.forEach((profile, idx) => {
      log(`${idx + 1}. ${profile.name} (${profile.email})`, colors.green);
      log(`   - Role: ${profile.role}`, colors.reset);
      log(`   - ID: ${profile.id}`, colors.reset);
      log(`   - Created: ${new Date(profile.created_at).toLocaleString()}`, colors.reset);
      log('');
    });
  }

  // Cek trigger
  log('\n🔧 Memeriksa Trigger handle_new_user()...', colors.cyan);
  const { data: triggers, error: trigError } = await supabase.rpc('check_trigger_exists' as any);

  // Karena RPC mungkin tidak ada, kita skip ini dan langsung kasih solusi

  log('\n📋 SOLUSI:', colors.yellow + colors.bright);
  log('\n1️⃣  Jalankan query ini di Supabase SQL Editor untuk memastikan trigger aktif:', colors.yellow);
  log('\n---SQL START---', colors.cyan);
  log(`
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
`, colors.reset);
  log('---SQL END---\n', colors.cyan);

  log('2️⃣  Untuk user yang sudah ada, jalankan manual insert ini:', colors.yellow);
  log('\n---SQL START---', colors.cyan);
  log(`
-- Ambil user dari auth.users dan masukkan ke profiles
INSERT INTO public.profiles (id, email, name, role)
SELECT 
    id,
    email,
    COALESCE(raw_user_meta_data->>'name', split_part(email, '@', 1)) as name,
    COALESCE(raw_user_meta_data->>'role', 'pembeli') as role
FROM auth.users
WHERE id NOT IN (SELECT id FROM public.profiles)
ON CONFLICT (id) DO NOTHING;
`, colors.reset);
  log('---SQL END---\n', colors.cyan);

  log('3️⃣  Setelah itu, jalankan script ini lagi untuk verifikasi:', colors.yellow);
  log('     npx tsx scripts/check-profiles-data.ts\n', colors.cyan);
}

main().catch((err) => {
  console.error(`\n❌ Error: ${err.message}\n`);
  process.exit(1);
});
