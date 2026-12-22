<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/layout.php';

$admin = requireAdminLogin();
$pdo = getDB();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $orderId = (int) ($_POST['order_id'] ?? 0);
    $newStatus = (string) ($_POST['status'] ?? '');

    if ($orderId > 0 && in_array($newStatus, ORDER_STATUSES, true)) {
        $stmt = $pdo->prepare('UPDATE orders SET status = ? WHERE order_id = ?');
        $stmt->execute([$newStatus, $orderId]);
        setFlash('success', "Status pesanan berhasil diperbarui menjadi \"$newStatus\" dan langsung sinkron ke HP pelanggan.");
    }
    $filterBack = isset($_GET['status']) ? '?status=' . urlencode((string) $_GET['status']) : '';
    header('Location: orders.php' . $filterBack);
    exit;
}

$filterStatus = (string) ($_GET['status'] ?? 'Semua');
$sql = 'SELECT
            o.*,
            u.nama AS customer_name,
            u.email AS customer_email,
            r.nama AS restaurant_name,
            c.nama AS courier_name,
            c.plat_kendaraan AS courier_plate
        FROM orders o
        JOIN users u ON u.user_id = o.user_id
        JOIN restaurants r ON r.restaurant_id = o.restaurant_id
        JOIN couriers c ON c.courier_id = o.courier_id';

$params = [];
if ($filterStatus !== 'Semua' && in_array($filterStatus, ORDER_STATUSES, true)) {
    $sql .= ' WHERE o.status = ?';
    $params[] = $filterStatus;
}
$sql .= ' ORDER BY o.order_id DESC';

$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$orders = $stmt->fetchAll();

// Ambil rincian item untuk setiap pesanan
$detailsByOrder = [];
if (count($orders) > 0) {
    $orderIds = array_map(static fn($o) => (int) $o['order_id'], $orders);
    $placeholders = implode(',', array_fill(0, count($orderIds), '?'));
    $dStmt = $pdo->prepare(
        "SELECT od.*, f.nama_makanan
         FROM order_details od
         JOIN foods f ON f.food_id = od.food_id
         WHERE od.order_id IN ($placeholders)"
    );
    $dStmt->execute($orderIds);
    foreach ($dStmt->fetchAll() as $row) {
        $detailsByOrder[(int) $row['order_id']][] = $row;
    }
}

renderAdminHeader('Pesanan Masuk (Real-Time)', 'orders', $admin, false);
?>

<!-- Filter Status & Auto Refresh -->
<section class="bg-surface rounded-2xl border border-border p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
  <div class="flex flex-wrap items-center gap-2">
    <?php foreach (array_merge(['Semua'], ORDER_STATUSES) as $st): ?>
      <?php $active = $filterStatus === $st; ?>
      <a href="orders.php?status=<?= urlencode($st) ?>"
         class="px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors <?= $active ? 'bg-primary text-white' : 'bg-canvas border border-border text-text-secondary hover:text-primary' ?>">
        <?= h($st) ?>
      </a>
    <?php endforeach; ?>
  </div>

  <div class="flex items-center gap-3">
    <label class="inline-flex items-center gap-2 text-xs text-text-secondary cursor-pointer">
      <input id="auto-refresh-toggle" type="checkbox" checked class="rounded border-border text-primary focus:ring-primary" />
      <span>Auto-refresh 10 dtk</span>
    </label>
    <a href="orders.php?status=<?= urlencode($filterStatus) ?>"
       class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-tint text-primary text-xs font-semibold hover:bg-primary hover:text-white transition-colors">
      <span class="material-symbols-outlined text-[16px]">refresh</span>
      <span>Muat Ulang</span>
    </a>
  </div>
</section>

<!-- Daftar Pesanan -->
<section class="space-y-4">
  <?php if (count($orders) === 0): ?>
    <div class="bg-surface rounded-2xl border border-border p-10 text-center text-sm text-text-secondary">
      Belum ada pesanan dengan status <strong><?= h($filterStatus) ?></strong>.
    </div>
  <?php else: ?>
    <?php foreach ($orders as $o): ?>
      <?php $items = $detailsByOrder[(int) $o['order_id']] ?? []; ?>
      <article class="bg-surface rounded-2xl border border-border p-5 shadow-sm space-y-4">
        <div class="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3.5">
          <div class="space-y-1">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="font-mono text-xs font-bold text-primary">#<?= h($o['order_code']) ?></span>
              <span class="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border <?= statusBadgeClass((string) $o['status']) ?>">
                <?= h($o['status']) ?>
              </span>
              <span class="text-xs text-text-secondary">• <?= h($o['tanggal']) ?></span>
            </div>
            <h3 class="text-base font-bold text-text-primary"><?= h($o['restaurant_name']) ?></h3>
            <p class="text-xs text-text-secondary">
              Pemesan: <strong class="text-text-primary"><?= h($o['customer_name']) ?></strong> (<?= h($o['customer_email']) ?>)
            </p>
          </div>

          <div class="text-right">
            <div class="text-lg font-bold text-primary tabular-nums"><?= h(formatRupiah((int) $o['total'])) ?></div>
            <div class="text-xs text-text-secondary"><?= h($o['metode_bayar']) ?> • Ongkir <?= h(formatRupiah((int) $o['ongkir'])) ?></div>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <!-- Rincian Menu -->
          <div class="rounded-xl bg-canvas border border-border p-3.5 space-y-1.5">
            <div class="font-semibold text-text-primary mb-1">Item Pesanan</div>
            <?php foreach ($items as $it): ?>
              <div class="flex justify-between gap-2 text-text-secondary">
                <span><?= (int) $it['jumlah'] ?>x <?= h($it['nama_makanan']) ?></span>
                <span class="font-medium text-text-primary tabular-nums"><?= h(formatRupiah((int) $it['harga'] * (int) $it['jumlah'])) ?></span>
              </div>
            <?php endforeach; ?>
            <?php if (trim((string) $o['catatan']) !== ''): ?>
              <div class="pt-1.5 mt-1.5 border-t border-border text-text-secondary">
                Catatan: <em><?= h($o['catatan']) ?></em>
              </div>
            <?php endif; ?>
          </div>

          <!-- Info GIS Pengantaran -->
          <div class="rounded-xl bg-canvas border border-border p-3.5 space-y-1.5">
            <div class="font-semibold text-text-primary mb-1">Informasi GIS &amp; Kurir</div>
            <div class="text-text-secondary">Tujuan: <strong class="text-text-primary"><?= h($o['alamat_pengiriman']) ?></strong></div>
            <div class="font-mono text-[11px] text-primary-light">
              Koordinat: <?= number_format((float) $o['tujuan_lat'], 5) ?>, <?= number_format((float) $o['tujuan_lng'], 5) ?>
              • Jarak <?= number_format((float) $o['jarak_km'], 1) ?> km
            </div>
            <div class="text-text-secondary">
              Kurir: <strong class="text-text-primary"><?= h($o['courier_name']) ?></strong> (<?= h($o['courier_plate']) ?>)
            </div>
          </div>
        </div>

        <!-- Tombol Ubah Status Instan -->
        <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span class="text-xs font-semibold text-text-secondary">Update Status Pengiriman:</span>
          <div class="flex flex-wrap gap-2">
            <?php foreach (ORDER_STATUSES as $st): ?>
              <?php $isCurrent = $o['status'] === $st; ?>
              <form method="POST">
                <input type="hidden" name="order_id" value="<?= (int) $o['order_id'] ?>" />
                <input type="hidden" name="status" value="<?= h($st) ?>" />
                <button type="submit"
                        class="px-3 py-1.5 rounded-full text-xs font-semibold transition-colors <?= $isCurrent ? ($st === 'Selesai' ? 'bg-success text-white' : 'bg-primary text-white') : 'bg-canvas border border-border text-text-secondary hover:border-primary hover:text-primary' ?>">
                  <?= h($st) ?>
                </button>
              </form>
            <?php endforeach; ?>
          </div>
        </div>
      </article>
    <?php endforeach; ?>
  <?php endif; ?>
</section>

<script>
  const toggle = document.getElementById('auto-refresh-toggle');
  setInterval(() => {
    if (toggle && toggle.checked) {
      window.location.reload();
    }
  }, 10000);
</script>

<?php renderAdminFooter(); ?>
