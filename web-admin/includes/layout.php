<?php
declare(strict_types=1);

function renderAdminHeader(string $pageTitle, string $activeNav, array $admin, bool $includeLeaflet = false): void
{
    $navItems = [
        ['key' => 'dashboard', 'label' => 'Dashboard & Peta GIS', 'href' => 'index.php', 'icon' => 'dashboard'],
        ['key' => 'orders', 'label' => 'Pesanan Masuk', 'href' => 'orders.php', 'icon' => 'receipt_long'],
        ['key' => 'restaurants', 'label' => 'Toko & Koordinat GIS', 'href' => 'restaurants.php', 'icon' => 'storefront'],
        ['key' => 'menus', 'label' => 'Menu Makanan', 'href' => 'menus.php', 'icon' => 'restaurant_menu'],
    ];

    $flash = getFlash();
    ?>
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title><?= h($pageTitle) ?> — NavEats Admin GIS</title>
  <script src="https://cdn.tailwindcss.com?plugins=forms"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            primary: '#0F2942',
            'primary-light': '#1E4E79',
            'primary-tint': '#EAF1F8',
            canvas: '#F7F9FC',
            surface: '#FFFFFF',
            border: '#E2E8F0',
            'text-primary': '#0B1B2B',
            'text-secondary': '#5A6B7C',
            'accent-warm': '#D97706',
            success: '#0F766E',
            'success-tint': '#E6F4F1',
            danger: '#DC2626',
            'danger-tint': '#FEE2E2',
          },
          fontFamily: {
            sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
            mono: ['"Spline Sans Mono"', 'monospace'],
          },
        },
      },
    };
  </script>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Spline+Sans+Mono:wght@500&display=swap" rel="stylesheet" />
  <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@300..600,0..1" rel="stylesheet" />
  <?php if ($includeLeaflet): ?>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"></script>
  <?php endif; ?>
  <style>
    .material-symbols-outlined { font-variation-settings: 'FILL' 0, 'wght' 450, 'GRAD' 0, 'opsz' 20; vertical-align: middle; }
    .leaflet-tile-pane { filter: saturate(0.82) brightness(1.02); }
  </style>
</head>
<body class="bg-canvas text-text-primary font-sans antialiased">
  <div class="min-h-screen flex flex-col lg:flex-row">
    <!-- Sidebar Deep Navy -->
    <aside class="w-full lg:w-64 bg-primary text-white flex flex-col shrink-0">
      <div class="px-5 py-5 border-b border-white/10 flex items-center gap-3">
        <div class="w-10 h-10 rounded-full bg-white text-primary flex items-center justify-center shrink-0">
          <svg width="22" height="22" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <path d="M16 3C10.477 3 6 7.477 6 13C6 20.25 16 29 16 29C16 29 26 20.25 26 13C26 7.477 21.523 3 16 3Z" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
            <path d="M13 9V14M13 14V18M11 9V12.5C11 13.328 11.672 14 12.5 14H13.5C14.328 14 15 13.328 15 12.5V9M19 9V18M19 9C20.105 9 21 9.895 21 11V13H19" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <div class="min-w-0">
          <div class="text-base font-bold tracking-tight">NavEats Admin</div>
          <div class="text-[11px] text-primary-tint/80 truncate">GIS Food Delivery • Bandung</div>
        </div>
      </div>

      <nav class="p-3 flex-1 flex flex-row lg:flex-col gap-1 overflow-x-auto">
        <?php foreach ($navItems as $item): ?>
          <?php $isActive = $activeNav === $item['key']; ?>
          <a href="<?= h($item['href']) ?>"
             class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors <?= $isActive ? 'bg-white text-primary font-semibold shadow-sm' : 'text-primary-tint/90 hover:bg-primary-light' ?>">
            <span class="material-symbols-outlined text-[20px]"><?= h($item['icon']) ?></span>
            <span><?= h($item['label']) ?></span>
          </a>
        <?php endforeach; ?>
      </nav>

      <div class="p-4 border-t border-white/10 hidden lg:block">
        <div class="text-xs text-primary-tint/70 mb-1">Database Terhubung</div>
        <div class="flex items-center gap-2 text-xs font-mono text-white">
          <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
          <span>PostGIS • Supabase</span>
        </div>
        <a href="logout.php" class="mt-4 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-danger text-white text-xs font-semibold transition-colors">
          <span class="material-symbols-outlined text-[16px]">logout</span>
          <span>Keluar Admin</span>
        </a>
      </div>
    </aside>

    <!-- Main Content -->
    <div class="flex-1 flex flex-col min-w-0">
      <header class="bg-surface border-b border-border px-6 py-4 flex items-center justify-between gap-4 sticky top-0 z-20">
        <div>
          <h1 class="text-lg font-bold text-text-primary"><?= h($pageTitle) ?></h1>
          <p class="text-xs text-text-secondary">Sinkronisasi real-time satu database dengan Aplikasi Mobile Android (Expo)</p>
        </div>
        <div class="flex items-center gap-3">
          <div class="hidden sm:flex flex-col text-right">
            <span class="text-sm font-semibold text-text-primary"><?= h($admin['nama']) ?></span>
            <span class="text-[11px] text-text-secondary"><?= h($admin['email']) ?></span>
          </div>
          <div class="w-9 h-9 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">
            <?= h(strtoupper(substr($admin['nama'], 0, 2))) ?>
          </div>
          <a href="logout.php" class="lg:hidden px-3 py-1.5 rounded-lg bg-danger-tint text-danger text-xs font-semibold">
            Keluar
          </a>
        </div>
      </header>

      <main class="p-6 flex-1 max-w-[1400px] w-full mx-auto space-y-6">
        <?php if ($flash): ?>
          <div class="rounded-xl px-4 py-3 text-sm font-medium border flex items-center gap-2 <?= $flash['type'] === 'error' ? 'bg-danger-tint text-danger border-red-200' : 'bg-success-tint text-success border-teal-200' ?>">
            <span class="material-symbols-outlined text-[18px]"><?= $flash['type'] === 'error' ? 'error' : 'check_circle' ?></span>
            <span><?= h($flash['message']) ?></span>
          </div>
        <?php endif; ?>
    <?php
}

function renderAdminFooter(): void
{
    ?>
      </main>
      <footer class="px-6 py-4 border-t border-border bg-surface text-xs text-text-secondary flex flex-wrap items-center justify-between gap-2">
        <span>NavEats Web Admin Panel (PHP + PostgreSQL/PostGIS Supabase) — Universitas Langlangbuana Bandung</span>
        <span class="font-mono">API Endpoint: /api/health.php</span>
      </footer>
    </div>
  </div>
</body>
</html>
    <?php
}
