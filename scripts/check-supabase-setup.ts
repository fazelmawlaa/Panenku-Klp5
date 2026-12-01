#!/usr/bin/env tsx
/**
 * PANENKU - Supabase Setup Checker
 * Script untuk memeriksa konfigurasi Supabase dan koneksi database
 * 
 * Usage: npx tsx scripts/check-supabase-setup.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import ws from 'ws';

// Warna untuk terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message: string, color: string = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function logSection(title: string) {
  console.log('\n' + '='.repeat(60));
  log(title, colors.cyan + colors.bright);
  console.log('='.repeat(60));
}

function logSuccess(message: string) {
  log(`✅ ${message}`, colors.green);
}

function logError(message: string) {
  log(`❌ ${message}`, colors.red);
}

function logWarning(message: string) {
  log(`⚠️  ${message}`, colors.yellow);
}

function logInfo(message: string) {
  log(`ℹ️  ${message}`, colors.blue);
}

async function checkEnvironmentVariables() {
  logSection('1️⃣  Memeriksa Environment Variables');

  const envPath = path.join(process.cwd(), '.env');
  const envExamplePath = path.join(process.cwd(), '.env.example');

  // Cek apakah .env ada
  if (!fs.existsSync(envPath)) {
    logError('.env file tidak ditemukan!');
    if (fs.existsSync(envExamplePath)) {
      logWarning('File .env.example ditemukan. Silakan salin ke .env');
      logInfo('Jalankan: cp .env.example .env');
    }
    return { success: false };
  }

  logSuccess('.env file ditemukan');

  // Load environment variables
  const envContent = fs.readFileSync(envPath, 'utf-8');
  const envLines = envContent.split('\n');
  const envVars: Record<string, string> = {};

  envLines.forEach((line) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...valueParts] = trimmed.split('=');
      if (key && valueParts.length > 0) {
        // Remove surrounding quotes if present
        let value = valueParts.join('=').trim();
        if ((value.startsWith('"') && value.endsWith('"')) || 
            (value.startsWith("'") && value.endsWith("'"))) {
          value = value.slice(1, -1);
        }
        envVars[key.trim()] = value;
      }
    }
  });

  // Cek VITE_SUPABASE_URL
  const supabaseUrl = envVars['VITE_SUPABASE_URL'];
  if (!supabaseUrl || supabaseUrl === 'https://your-project-id.supabase.co') {
    logError('VITE_SUPABASE_URL tidak dikonfigurasi atau masih menggunakan nilai default');
    logInfo('Dapatkan dari: Supabase Dashboard → Settings → API → Project URL');
    return { success: false };
  }
  logSuccess(`VITE_SUPABASE_URL: ${supabaseUrl.substring(0, 30)}...`);

  // Cek VITE_SUPABASE_ANON_KEY
  const supabaseKey = envVars['VITE_SUPABASE_ANON_KEY'];
  if (!supabaseKey || supabaseKey === 'your-anon-key-here') {
    logError('VITE_SUPABASE_ANON_KEY tidak dikonfigurasi atau masih menggunakan nilai default');
    logInfo('Dapatkan dari: Supabase Dashboard → Settings → API → anon public key');
    return { success: false };
  }
  logSuccess(`VITE_SUPABASE_ANON_KEY: ${supabaseKey.substring(0, 30)}...`);

  return { success: true, supabaseUrl, supabaseKey };
}

async function checkSupabaseConnection(url: string, key: string) {
  logSection('2️⃣  Memeriksa Koneksi ke Supabase');

  try {
    const supabase = createClient(url, key, {
      auth: {
        persistSession: false,
      },
      global: {
        fetch: fetch as any,
      },
      realtime: {
        transport: ws as any,
      },
    });

    // Test connection dengan query sederhana
    const { data, error } = await supabase.from('profiles').select('count').limit(0);

    if (error) {
      if (error.message.includes('relation') && error.message.includes('does not exist')) {
        logError('Tabel "profiles" tidak ditemukan di database!');
        logWarning('Schema SQL belum dijalankan di Supabase');
        logInfo('Solusi:');
        logInfo('  1. Buka Supabase Dashboard → SQL Editor');
        logInfo('  2. Salin isi file supabase/schema.sql');
        logInfo('  3. Paste dan jalankan query tersebut');
        return { success: false, tableExists: false };
      }

      if (error.message.includes('permission denied')) {
        logError('Permission denied: RLS policies terlalu ketat atau grants tidak ada');
        logInfo('Pastikan grants sudah dijalankan di schema.sql');
        return { success: false, permissionError: true };
      }

      logError(`Error koneksi: ${error.message}`);
      return { success: false, error: error.message };
    }

    logSuccess('Koneksi ke Supabase berhasil!');
    logSuccess('Tabel "profiles" ditemukan');
    return { success: true };
  } catch (err: any) {
    logError(`Gagal terkoneksi ke Supabase: ${err.message}`);
    return { success: false, error: err.message };
  }
}

async function checkDatabaseStructure(url: string, key: string) {
  logSection('3️⃣  Memeriksa Struktur Database');

  const supabase = createClient(url, key, {
    auth: { persistSession: false },
    global: { fetch: fetch as any },
    realtime: { transport: ws as any },
  });
  const tables = [
    'profiles',
    'products',
    'cart_items',
    'orders',
    'order_items',
    'mentors',
    'chat_sessions',
    'chat_messages',
  ];

  let allTablesExist = true;

  for (const table of tables) {
    try {
      const { error } = await supabase.from(table).select('count').limit(0);

      if (error) {
        if (error.message.includes('does not exist')) {
          logError(`Tabel "${table}" tidak ditemukan`);
          allTablesExist = false;
        } else {
          logWarning(`Tabel "${table}": ${error.message}`);
        }
      } else {
        logSuccess(`Tabel "${table}" ✓`);
      }
    } catch (err: any) {
      logError(`Tabel "${table}": ${err.message}`);
      allTablesExist = false;
    }
  }

  if (!allTablesExist) {
    logWarning('\nBeberapa tabel tidak ditemukan. Jalankan schema.sql di Supabase!');
    return { success: false };
  }

  logSuccess('\n✅ Semua tabel utama ditemukan!');
  return { success: true };
}

async function testRegistration(url: string, key: string) {
  logSection('4️⃣  Testing Fungsi Registrasi (Simulasi)');

  const supabase = createClient(url, key, {
    auth: { persistSession: false },
    global: { fetch: fetch as any },
    realtime: { transport: ws as any },
  });

  // Test insert ke profiles (simulasi registrasi)
  const testEmail = `test-${Date.now()}@panenku.test`;
  const testProfile = {
    id: crypto.randomUUID(),
    email: testEmail,
    name: 'Test User',
    role: 'pembeli',
    phone: '081234567890',
    location: 'Test Location',
  };

  logInfo(`Mencoba insert profil test: ${testEmail}`);

  try {
    const { data, error } = await supabase.from('profiles').insert([testProfile]).select();

    if (error) {
      logError(`Gagal insert test profile: ${error.message}`);

      if (error.message.includes('permission denied')) {
        logWarning('RLS Policy mungkin terlalu ketat');
        logInfo('Periksa policies di Supabase Dashboard → Authentication → Policies');
      }

      return { success: false };
    }

    logSuccess('✅ Test insert berhasil!');

    // Cleanup: hapus test data
    logInfo('Membersihkan test data...');
    await supabase.from('profiles').delete().eq('email', testEmail);
    logSuccess('Test data dibersihkan');

    return { success: true };
  } catch (err: any) {
    logError(`Exception saat test: ${err.message}`);
    return { success: false };
  }
}

async function checkAuthConfiguration(url: string, key: string) {
  logSection('5️⃣  Memeriksa Konfigurasi Supabase Auth');

  logInfo('Periksa secara manual di Supabase Dashboard:');
  logInfo('  → Authentication → Providers → Email');
  logInfo('');
  logInfo('Untuk testing cepat, nonaktifkan "Confirm email"');
  logInfo('Untuk production, aktifkan "Confirm email"');
  logInfo('');

  return { success: true };
}

// Main execution
async function main() {
  log('\n🚀 PANENKU - Supabase Setup Checker\n', colors.bright + colors.cyan);

  // Step 1: Check environment variables
  const envCheck = await checkEnvironmentVariables();
  if (!envCheck.success) {
    logError('\n❌ Setup gagal: Environment variables tidak lengkap\n');
    process.exit(1);
  }

  // Step 2: Check connection
  const connCheck = await checkSupabaseConnection(envCheck.supabaseUrl!, envCheck.supabaseKey!);
  if (!connCheck.success) {
    if (connCheck.tableExists === false) {
      logError('\n❌ Setup belum lengkap: Jalankan schema.sql di Supabase\n');
    }
    process.exit(1);
  }

  // Step 3: Check database structure
  const structureCheck = await checkDatabaseStructure(
    envCheck.supabaseUrl!,
    envCheck.supabaseKey!
  );

  // Step 4: Test registration
  if (structureCheck.success) {
    await testRegistration(envCheck.supabaseUrl!, envCheck.supabaseKey!);
  }

  // Step 5: Auth configuration reminder
  await checkAuthConfiguration(envCheck.supabaseUrl!, envCheck.supabaseKey!);

  // Final summary
  logSection('📊 Ringkasan Pemeriksaan');

  if (envCheck.success && connCheck.success && structureCheck.success) {
    logSuccess('✅ Setup Supabase LENGKAP dan SIAP DIGUNAKAN!');
    logInfo('\nAnda sekarang bisa:');
    logInfo('  1. Menjalankan: npm run dev');
    logInfo('  2. Buka: http://localhost:5173/daftar');
    logInfo('  3. Coba daftar akun baru');
    logInfo('  4. Cek di Supabase Dashboard → Table Editor → profiles');
  } else {
    logWarning('\n⚠️  Setup belum lengkap. Ikuti instruksi di atas untuk menyelesaikannya.');
  }

  console.log('');
}

main().catch((err) => {
  logError(`\n❌ Error fatal: ${err.message}\n`);
  process.exit(1);
});
