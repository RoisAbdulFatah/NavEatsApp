<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/layout.php';

$admin = requireAdminLogin();
$pdo = getDB();

$restaurants = $pdo->query('SELECT restaurant_id, nama, kategori FROM restaurants ORDER BY nama ASC')->fetchAll();
$selectedRestoId = isset($_GET['restaurant_id'])
    ? (int) $_GET['restaurant_id']
    : (count($restaurants) > 0 ? (int) $restaurants[0]['restaurant_id'] : 0);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $action = (string) ($_POST['action'] ?? '');
    $redirectRestoId = (int) ($_POST['restaurant_id'] ?? $selectedRestoId);

    if ($action === 'save') {
        $foodId = (int) ($_POST['food_id'] ?? 0);
        $restoId = (int) ($_POST['restaurant_id'] ?? 0);
        $nama = trim((string) ($_POST['nama_makanan'] ?? ''));
        $deskripsi = trim((string) ($_POST['deskripsi'] ?? 'Menu spesial pilihan sekitar Bandung.'));
        $kategori = trim((string) ($_POST['kategori'] ?? 'Nasi & Ayam'));
        $harga = (int) preg_replace('/[^0-9]/', '', (string) ($_POST['harga'] ?? '0'));
        $fotoUrl = trim((string) ($_POST['foto_url'] ?? ''));
        $isAvailable = isset($_POST['is_available']) ? 1 : 0;

        if ($fotoUrl === '') {
            $fotoUrl = getDefaultCategoryPhoto($kategori);
        }

        if ($restoId <= 0 || $nama === '' || $harga < 1000) {
            setFlash('error', 'Pilih toko, isi nama menu, dan masukkan harga minimal Rp 1.000.');
        } elseif ($foodId > 0) {
            $stmt = $pdo->prepare(
                'UPDATE foods SET restaurant_id = ?, nama_makanan = ?, deskripsi = ?, kategori = ?, harga = ?, foto_url = ?, is_available = ?
                 WHERE food_id = ?'
            );
            $stmt->execute([$restoId, $nama, $deskripsi, $kategori, $harga, $fotoUrl, $isAvailable, $foodId]);
            setFlash('success', "Menu \"$nama\" berhasil diperbarui.");
        } else {
            $stmt = $pdo->prepare(
                'INSERT INTO foods (restaurant_id, nama_makanan, deskripsi, kategori, harga, foto_url, is_available)
                 VALUES (?, ?, ?, ?, ?, ?, ?)'
            );
            $stmt->execute([$restoId, $nama, $deskripsi, $kategori, $harga, $fotoUrl, $isAvailable]);
            setFlash('success', "Menu baru \"$nama\" berhasil ditambahkan dan langsung tampil di aplikasi mobile.");
        }
        header('Location: menus.php?restaurant_id=' . $redirectRestoId);
        exit;
    }

    if ($action === 'delete') {
        $foodId = (int) ($_POST['food_id'] ?? 0);
        if ($foodId > 0) {
            $stmt = $pdo->prepare('DELETE FROM foods WHERE food_id = ?');
            $stmt->execute([$foodId]);
            setFlash('success', 'Menu berhasil dihapus.');
        }
        header('Location: menus.php?restaurant_id=' . $redirectRestoId);
        exit;
    }
}

$editFoodId = isset($_GET['edit']) ? (int) $_GET['edit'] : 0;
$editFood = null;
if ($editFoodId > 0) {
    $stmt = $pdo->prepare('SELECT * FROM foods WHERE food_id = ? LIMIT 1');
    $stmt->execute([$editFoodId]);
    $editFood = $stmt->fetch() ?: null;
    if ($editFood) {
        $selectedRestoId = (int) $editFood['restaurant_id'];
    }
}

$foods = [];
if ($selectedRestoId > 0) {
    $stmt = $pdo->prepare('SELECT * FROM foods WHERE restaurant_id = ? ORDER BY food_id DESC');
    $stmt->execute([$selectedRestoId]);
    $foods = $stmt->fetchAll();
}

renderAdminHeader('Manajemen Menu Makanan', 'menus', $admin, false);
?>

<!-- Filter Toko -->
<section class="bg-surface rounded-2xl border border-border p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
  <form method="GET" class="flex flex-wrap items-center gap-3">
    <label for="restaurant_id" class="text-xs font-semibold text-text-secondary">Pilih Toko:</label>
    <select id="restaurant_id" name="restaurant_id" onchange="this.form.submit()"
            class="rounded-xl border border-border bg-canvas px-3.5 py-2 text-sm font-medium text-text-primary focus:border-primary focus:ring-1 focus:ring-primary min-w-[260px]">
      <?php foreach ($restaurants as $r): ?>
        <option value="<?= (int) $r['restaurant_id'] ?>" <?= (int) $r['restaurant_id'] === $selectedRestoId ? 'selected' : '' ?>>
          <?= h($r['nama']) ?> (<?= h($r['kategori']) ?>)
        </option>
      <?php endforeach; ?>
    </select>
  </form>
  <span class="text-xs text-text-secondary">Total menu pada toko terpilih: <strong class="text-primary"><?= count($foods) ?></strong></span>
</section>

<div class="grid grid-cols-1 xl:grid-cols-12 gap-6">
  <!-- Form Menu -->
  <section class="xl:col-span-4 bg-surface rounded-2xl border border-border p-5 shadow-sm space-y-4 h-fit">
    <div class="flex items-center justify-between">
      <h2 class="text-base font-bold text-text-primary"><?= $editFood ? 'Edit Menu Makanan' : 'Tambah Menu Baru' ?></h2>
      <?php if ($editFood): ?>
        <a href="menus.php?restaurant_id=<?= $selectedRestoId ?>" class="text-xs font-semibold text-primary-light hover:underline">Batal</a>
      <?php endif; ?>
    </div>

    <form method="POST" class="space-y-3.5">
      <input type="hidden" name="action" value="save" />
      <input type="hidden" name="food_id" value="<?= $editFood ? (int) $editFood['food_id'] : 0 ?>" />
      <input type="hidden" name="restaurant_id" value="<?= $selectedRestoId ?>" />

      <div>
        <label class="block text-xs font-semibold text-text-primary mb-1">Nama Makanan / Minuman</label>
        <input name="nama_makanan" required value="<?= h($editFood['nama_makanan'] ?? '') ?>"
               placeholder="Contoh: Nasi Tutug Oncom Ayam Goreng"
               class="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary" />
      </div>

      <div>
        <label class="block text-xs font-semibold text-text-primary mb-1">Deskripsi</label>
        <textarea name="deskripsi" rows="3" placeholder="Penjelasan singkat rasa dan porsi..."
                  class="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary"><?= h($editFood['deskripsi'] ?? '') ?></textarea>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-text-primary mb-1">Kategori</label>
          <select name="kategori" class="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary">
            <?php foreach (FOOD_CATEGORIES as $cat): ?>
              <option value="<?= h($cat) ?>" <?= ($editFood['kategori'] ?? '') === $cat ? 'selected' : '' ?>>
                <?= h($cat) ?>
              </option>
            <?php endforeach; ?>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-text-primary mb-1">Harga (Rp)</label>
          <input name="harga" type="number" min="1000" step="500" required
                 value="<?= h((string) ($editFood['harga'] ?? '18000')) ?>"
                 class="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary" />
        </div>
      </div>

      <div>
        <label class="block text-xs font-semibold text-text-primary mb-1">URL Foto (Opsional)</label>
        <input name="foto_url" value="<?= h($editFood['foto_url'] ?? '') ?>"
               placeholder="Kosongkan untuk foto default kategori"
               class="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary" />
      </div>

      <label class="flex items-center gap-2 text-xs font-medium text-text-primary cursor-pointer">
        <input type="checkbox" name="is_available" value="1"
               <?= (!isset($editFood) || (int) $editFood['is_available'] === 1) ? 'checked' : '' ?>
               class="rounded border-border text-primary focus:ring-primary" />
        <span>Tersedia untuk dipesan di aplikasi mobile</span>
      </label>

      <button type="submit" class="w-full rounded-xl bg-primary hover:bg-primary-light text-white font-semibold text-sm py-3 transition-colors">
        <?= $editFood ? 'Simpan Perubahan Menu' : 'Tambah Menu' ?>
      </button>
    </form>
  </section>

  <!-- Daftar Menu -->
  <section class="xl:col-span-8 bg-surface rounded-2xl border border-border shadow-sm overflow-hidden">
    <div class="px-5 py-4 border-b border-border">
      <h2 class="text-base font-bold text-text-primary">Daftar Menu pada Toko Terpilih</h2>
    </div>

    <?php if (count($foods) === 0): ?>
      <div class="p-10 text-center text-sm text-text-secondary">
        Belum ada menu pada toko ini. Tambahkan menu pertama melalui formulir di samping.
      </div>
    <?php else: ?>
      <div class="divide-y divide-border">
        <?php foreach ($foods as $f): ?>
          <div class="p-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:bg-canvas/60">
            <img src="<?= h($f['foto_url']) ?>" alt="<?= h($f['nama_makanan']) ?>"
                 class="w-16 h-16 rounded-xl object-cover bg-canvas border border-border shrink-0" />
            <div class="flex-1 min-w-0 space-y-1">
              <div class="flex items-center gap-2 flex-wrap">
                <h3 class="text-sm font-bold text-text-primary"><?= h($f['nama_makanan']) ?></h3>
                <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold <?= (int) $f['is_available'] === 1 ? 'bg-success-tint text-success' : 'bg-danger-tint text-danger' ?>">
                  <?= (int) $f['is_available'] === 1 ? 'Tersedia' : 'Habis' ?>
                </span>
              </div>
              <p class="text-xs text-text-secondary line-clamp-2"><?= h($f['deskripsi']) ?></p>
              <div class="text-sm font-bold text-primary tabular-nums"><?= h(formatRupiah((int) $f['harga'])) ?></div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <a href="menus.php?restaurant_id=<?= $selectedRestoId ?>&edit=<?= (int) $f['food_id'] ?>"
                 class="px-3 py-1.5 rounded-lg bg-canvas border border-border text-text-primary text-xs font-semibold hover:border-primary">
                Edit
              </a>
              <form method="POST" onsubmit="return confirm('Hapus menu <?= h($f['nama_makanan']) ?>?');">
                <input type="hidden" name="action" value="delete" />
                <input type="hidden" name="restaurant_id" value="<?= $selectedRestoId ?>" />
                <input type="hidden" name="food_id" value="<?= (int) $f['food_id'] ?>" />
                <button type="submit" class="px-3 py-1.5 rounded-lg bg-danger-tint text-danger text-xs font-semibold hover:bg-danger hover:text-white transition-colors">
                  Hapus
                </button>
              </form>
            </div>
          </div>
        <?php endforeach; ?>
      </div>
    <?php endif; ?>
  </section>
</div>

<?php renderAdminFooter(); ?>
