<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/layout.php';

$admin = requireAdminLogin();
$pdo = getDB();

$totalRestaurants = (int) $pdo->query('SELECT COUNT(*) FROM restaurants')->fetchColumn();
$totalFoods = (int) $pdo->query('SELECT COUNT(*) FROM foods WHERE is_available = 1')->fetchColumn();
$totalOrders = (int) $pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn();
$activeOrders = (int) $pdo->query("SELECT COUNT(*) FROM orders WHERE status != 'Selesai'")->fetchColumn();
$totalRevenue = (int) $pdo->query('SELECT COALESCE(SUM(total), 0) FROM orders')->fetchColumn();
$totalCustomers = (int) $pdo->query("SELECT COUNT(*) FROM users WHERE role = 'Pelanggan'")->fetchColumn();

$restaurants = $pdo->query('SELECT * FROM restaurants ORDER BY restaurant_id DESC')->fetchAll();
$categoryStats = $pdo->query(
    'SELECT kategori, COUNT(*) AS jumlah FROM restaurants GROUP BY kategori ORDER BY jumlah DESC, kategori ASC'
)->fetchAll();

$recentOrders = $pdo->query(
    'SELECT o.*, u.nama AS customer_name, r.nama AS restaurant_name
     FROM orders o
     JOIN users u ON u.user_id = o.user_id
     JOIN restaurants r ON r.restaurant_id = o.restaurant_id
     ORDER BY o.order_id DESC
     LIMIT 6'
)->fetchAll();

$maxCat = max(1, ...array_map(static fn($c) => (int) $c['jumlah'], $categoryStats ?: [['jumlah' => 1]]));

renderAdminHeader('Dashboard & Peta GIS', 'dashboard', $admin, true);
?>

<!-- 4 KPI Cards -->
<section class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
  <div class="bg-primary text-white rounded-2xl p-5 shadow-sm">
    <div class="flex items-center justify-between">
      <span class="text-xs font-medium text-primary-tint">Total Omzet Global</span>
      <span class="material-symbols-outlined text-primary-tint">payments</span>
    </div>
    <div class="text-2xl font-bold mt-2 tabular-nums"><?= h(formatRupiah($totalRevenue)) ?></div>
    <div class="text-xs text-primary-tint/80 mt-1"><?= $totalOrders ?> total pesanan • <?= $activeOrders ?> berlangsung</div>
  </div>

  <div class="bg-surface rounded-2xl border border-border p-5 shadow-sm">
    <div class="flex items-center justify-between">
      <span class="text-xs font-medium text-text-secondary">Toko / Restoran GIS</span>
      <span class="w-8 h-8 rounded-lg bg-primary-tint text-primary flex items-center justify-center">
        <span class="material-symbols-outlined text-[18px]">storefront</span>
      </span>
    </div>
    <div class="text-2xl font-bold text-primary mt-2 tabular-nums"><?= $totalRestaurants ?></div>
    <div class="text-xs text-text-secondary mt-1">Titik koordinat aktif di Kota Bandung</div>
  </div>

  <div class="bg-surface rounded-2xl border border-border p-5 shadow-sm">
    <div class="flex items-center justify-between">
      <span class="text-xs font-medium text-text-secondary">Menu Tersedia</span>
      <span class="w-8 h-8 rounded-lg bg-primary-tint text-primary flex items-center justify-center">
        <span class="material-symbols-outlined text-[18px]">restaurant_menu</span>
      </span>
    </div>
    <div class="text-2xl font-bold text-primary mt-2 tabular-nums"><?= $totalFoods ?></div>
    <div class="text-xs text-text-secondary mt-1">Tampil otomatis di aplikasi mobile</div>
  </div>

  <div class="bg-surface rounded-2xl border border-border p-5 shadow-sm">
    <div class="flex items-center justify-between">
      <span class="text-xs font-medium text-text-secondary">Pelanggan Terdaftar</span>
      <span class="w-8 h-8 rounded-lg bg-primary-tint text-primary flex items-center justify-center">
        <span class="material-symbols-outlined text-[18px]">group</span>
      </span>
    </div>
    <div class="text-2xl font-bold text-primary mt-2 tabular-nums"><?= $totalCustomers ?></div>
    <div class="text-xs text-text-secondary mt-1">Pengguna aplikasi Android NavEats</div>
  </div>
</section>

<!-- Peta GIS + Distribusi Kategori -->
<section class="grid grid-cols-1 xl:grid-cols-3 gap-6">
  <div class="xl:col-span-2 bg-surface rounded-2xl border border-border p-5 shadow-sm space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 class="text-base font-bold text-text-primary">Peta Persebaran Spasial Restoran (Kota Bandung)</h2>
        <p class="text-xs text-text-secondary">Titik pusat: Universitas Langlangbuana Bandung (<span class="font-mono"><?= UNLA_LAT ?>, <?= UNLA_LNG ?></span>)</p>
      </div>
      <a href="restaurants.php" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-light">
        <span class="material-symbols-outlined text-[16px]">add_location_alt</span>
        <span>Kelola Toko GIS</span>
      </a>
    </div>
    <div id="dashboard-map" class="w-full h-[360px] rounded-xl border border-border z-0"></div>
  </div>

  <div class="bg-surface rounded-2xl border border-border p-5 shadow-sm flex flex-col justify-between gap-5">
    <div class="space-y-4">
      <h2 class="text-base font-bold text-text-primary">Persebaran Kategori Toko</h2>
      <div class="space-y-3.5">
        <?php foreach ($categoryStats as $idx => $cat): ?>
          <?php $pct = max(12, (int) round(((int) $cat['jumlah'] / $maxCat) * 100)); ?>
          <div class="space-y-1.5">
            <div class="flex justify-between text-xs">
              <span class="font-medium text-text-primary"><?= h($cat['kategori']) ?></span>
              <span class="font-semibold text-primary tabular-nums"><?= (int) $cat['jumlah'] ?> titik</span>
            </div>
            <div class="w-full h-2.5 rounded-full bg-canvas overflow-hidden">
              <div class="h-full rounded-full <?= $idx % 2 === 0 ? 'bg-primary' : 'bg-primary-light' ?>" style="width: <?= $pct ?>%"></div>
            </div>
          </div>
        <?php endforeach; ?>
      </div>
    </div>

    <div class="rounded-xl bg-primary-tint/70 border border-border p-4 space-y-1.5">
      <div class="text-xs font-semibold text-primary">Tips Demo Presentasi</div>
      <p class="text-xs text-text-secondary leading-relaxed">
        Tambahkan toko baru di menu <strong>Toko &amp; Koordinat GIS</strong>, lalu tarik ke bawah (<em>pull-to-refresh</em>) di HP Android — titik toko baru langsung muncul di Beranda &amp; Peta GIS pengguna!
      </p>
    </div>
  </div>
</section>

<!-- Pesanan Terbaru -->
<section class="bg-surface rounded-2xl border border-border shadow-sm overflow-hidden">
  <div class="px-5 py-4 border-b border-border flex items-center justify-between">
    <div>
      <h2 class="text-base font-bold text-text-primary">Pesanan Terbaru dari Aplikasi Mobile</h2>
      <p class="text-xs text-text-secondary">Menampilkan 6 transaksi paling baru di database PostgreSQL (Supabase)</p>
    </div>
    <a href="orders.php" class="text-xs font-semibold text-primary-light hover:underline">Lihat Semua Pesanan →</a>
  </div>
  <div class="overflow-x-auto">
    <table class="w-full text-left text-sm">
      <thead class="bg-canvas text-xs text-text-secondary border-b border-border">
        <tr>
          <th class="px-5 py-3 font-semibold">Kode</th>
          <th class="px-5 py-3 font-semibold">Pelanggan</th>
          <th class="px-5 py-3 font-semibold">Restoran</th>
          <th class="px-5 py-3 font-semibold">Jarak GIS</th>
          <th class="px-5 py-3 font-semibold">Total</th>
          <th class="px-5 py-3 font-semibold">Status</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-border">
        <?php foreach ($recentOrders as $order): ?>
          <tr class="hover:bg-canvas/70">
            <td class="px-5 py-3.5 font-mono text-xs font-semibold text-primary">#<?= h($order['order_code']) ?></td>
            <td class="px-5 py-3.5 text-text-primary font-medium"><?= h($order['customer_name']) ?></td>
            <td class="px-5 py-3.5 text-text-secondary"><?= h($order['restaurant_name']) ?></td>
            <td class="px-5 py-3.5 font-mono text-xs text-text-secondary"><?= number_format((float) $order['jarak_km'], 1) ?> km</td>
            <td class="px-5 py-3.5 font-semibold text-primary tabular-nums"><?= h(formatRupiah((int) $order['total'])) ?></td>
            <td class="px-5 py-3.5">
              <span class="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border <?= statusBadgeClass((string) $order['status']) ?>">
                <?= h($order['status']) ?>
              </span>
            </td>
          </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</section>

<script>
  const dashboardMap = L.map('dashboard-map').setView([<?= UNLA_LAT ?>, <?= UNLA_LNG ?>], 13);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(dashboardMap);

  // Titik Kampus Universitas Langlangbuana
  L.circleMarker([<?= UNLA_LAT ?>, <?= UNLA_LNG ?>], {
    radius: 9,
    color: '#FFFFFF',
    weight: 3,
    fillColor: '#0F766E',
    fillOpacity: 1
  }).addTo(dashboardMap).bindPopup('<strong>Universitas Langlangbuana Bandung</strong><br/>Titik Pusat Studi Kasus');

  L.circle([<?= UNLA_LAT ?>, <?= UNLA_LNG ?>], {
    radius: 2000,
    color: '#1E4E79',
    weight: 1.5,
    dashArray: '6,5',
    fillColor: '#1E4E79',
    fillOpacity: 0.08
  }).addTo(dashboardMap);

  const restos = <?= json_encode($restaurants, JSON_UNESCAPED_UNICODE) ?>;
  restos.forEach((r) => {
    L.circleMarker([Number(r.latitude), Number(r.longitude)], {
      radius: 7,
      color: '#FFFFFF',
      weight: 2,
      fillColor: '#0F2942',
      fillOpacity: 0.95
    }).addTo(dashboardMap).bindPopup(
      `<strong>${r.nama}</strong><br/><span style="font-size:11px;color:#5A6B7C">${r.kategori} • ★ ${Number(r.rating).toFixed(1)}</span><br/><span style="font-size:11px">${r.alamat}</span>`
    );
  });
</script>

<?php renderAdminFooter(); ?>
