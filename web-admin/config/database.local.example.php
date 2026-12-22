<?php
declare(strict_types=1);

/**
 * Contoh konfigurasi lokal untuk menghubungkan PHP lokal ke Supabase (PostgreSQL + PostGIS).
 * Salin file ini menjadi `database.local.php` (tidak ikut di-upload ke GitHub).
 *
 * PENTING: Gunakan URI "Session Pooler" (IPv4) dari Supabase -> Connect -> Session Pooler.
 */
return [
    'database_url' => 'postgresql://postgres.PROJECT_REF:PASSWORD_SUPABASE@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres',
    'sslmode' => 'require',
];
