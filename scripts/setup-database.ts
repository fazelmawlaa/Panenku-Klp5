#!/usr/bin/env tsx
/**
 * PANENKU - Database Setup Script
 * Script untuk menjalankan schema SQL secara otomatis ke Supabase
 * 
 * Usage: npx tsx scripts/setup-database.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
};

function log(message: string, color: string = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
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
  log(`ℹ️  ${message}`, colors.cyan);
}

async function main() {
  log('\n🔧 PANENKU - Database Setup\n', colors.bright + colors.cyan);

  // Load environment
  const envPath = path.join(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) {
    logError('.env file tidak ditemukan!');
    logInfo('Salin .env.example ke .env dan isi dengan kredensial Supabase Anda');
    process.exit(1);
  }

  const envContent = fs.readFileSync(envPath, 'utf-8');
  const envVars: Record<string, string> = {};

  envContent.split('\n').forEach((line) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...valueParts] = trimmed.split('=');
      if (key && valueParts.length > 0) {
        envVars[key.trim()] = valueParts.join('=').trim();
      }
    }
  });

  const supabaseUrl = envVars['VITE_SUPABASE_URL'];
  const supabaseKey = envVars['VITE_SUPABASE_SERVICE_ROLE_KEY'] || envVars['VITE_SUPABASE_ANON_KEY'];

  if (!supabaseUrl || !supabaseKey) {
    logError('Environment variables tidak lengkap!');
    logInfo('Pastikan VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY sudah diisi di .env');
    process.exit(1);
  }

  logSuccess('Environment variables loaded');

  // Load schema SQL
  const schemaPath = path.join(process.cwd(), 'supabase', 'schema.sql');
  if (!fs.existsSync(schemaPath)) {
    logError('File supabase/schema.sql tidak ditemukan!');
    process.exit(1);
  }

  const schema = fs.readFileSync(schemaPath, 'utf-8');
  logSuccess('Schema SQL loaded');

  logWarning('\n⚠️  PERINGATAN:');
  logWarning('Script ini akan mencoba menjalankan schema SQL menggunakan API Supabase.');
  logWarning('Namun, beberapa perintah SQL mungkin memerlukan akses service_role.');
  logWarning('');
  logWarning('Cara TERBAIK untuk setup database:');
  logInfo('  1. Buka Supabase Dashboard → SQL Editor');
  logInfo('  2. Salin isi file supabase/schema.sql');
  logInfo('  3. Paste dan jalankan di SQL Editor');
  logWarning('');

  // Buat Supabase client
  const supabase = createClient(supabaseUrl, supabaseKey);

  logInfo('\n🚀 Mencoba membuat tabel profiles...');

  // Karena kita tidak bisa execute raw SQL via API (kecuali dengan service role),
  // kita akan memberi instruksi manual
  logWarning('\n❌ Script otomatis terbatas karena keamanan Supabase API');
  logInfo('\n📋 Ikuti langkah manual ini:');
  logInfo('');
  logInfo('1. Buka: https://app.supabase.com/project/_/sql');
  logInfo('2. Klik "New Query"');
  logInfo('3. Buka file: supabase/schema.sql');
  logInfo('4. Salin SEMUA isi file tersebut');
  logInfo('5. Paste ke SQL Editor');
  logInfo('6. Klik "Run" atau tekan Ctrl/Cmd + Enter');
  logInfo('');
  logSuccess('✅ Setelah selesai, jalankan: npx tsx scripts/check-supabase-setup.ts');
  logInfo('');
}

main().catch((err) => {
  logError(`\n❌ Error: ${err.message}\n`);
  process.exit(1);
});
