<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/layout.php';

$admin = requireAdminLogin();
$pdo = getDB();

// Handle POST Actions (Create / Update / Delete)
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $action = (string) ($_POST['action'] ?? '');

    if ($action === 'save') {
        $id = (int) ($_POST['restaurant_id'] ?? 0);
        $nama = trim((string) ($_POST['nama'] ?? ''));
        $kategori = trim((string) ($_POST['kategori'] ?? 'Nasi & Ayam'));
        $alamat = trim((string) ($_POST['alamat'] ?? ''));
        $jamBuka = trim((string) ($_POST['jam_buka'] ?? '09.00 - 21.00'));
        $rating = min(5.0, max(1.0, (float) ($_POST['rating'] ?? 4.7)));
        $lat = (float) str_replace(',', '.', (string) ($_POST['latitude'] ?? UNLA_LAT));
        $lng = (float) str_replace(',', '.', (string) ($_POST['longitude'] ?? UNLA_LNG));
        $fotoUrl = trim((string) ($_POST['foto_url'] ?? ''));
        if ($fotoUrl === '') {
            $fotoUrl = getDefaultCategoryPhoto($kategori);
        }

        if ($nama === '' || $alamat === '') {
            setFlash('error', 'Nama toko dan alamat wajib diisi.');
        } elseif ($lat < -90 || $lat > 90 || $lng < -180 || $lng > 180) {
            setFlash('error', 'Koordinat Latitude / Longitude tidak valid.');
        } elseif ($id > 0) {
            $stmt = $pdo->prepare(
                'UPDATE restaurants
                 SET nama = ?, kategori = ?, alamat = ?, rating = ?, jam_buka = ?, foto_url = ?,
                     latitude = ?, longitude = ?,
                     geom = ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography
                 WHERE restaurant_id = ?'
            );
            $stmt->execute([$nama, $kategori, $alamat, $rating, $jamBuka, $fotoUrl, $lat, $lng, $lng, $lat, $id]);
            setFlash('success', "Data toko \"$nama\" berhasil diperbarui dan langsung sinkron ke mobile.");
        } else {
            $stmt = $pdo->prepare(
                'INSERT INTO restaurants
                  (nama, kategori, alamat, rating, jam_buka, foto_url, latitude, longitude, geom)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography)'
            );
            $stmt->execute([$nama, $kategori, $alamat, $rating, $jamBuka, $fotoUrl, $lat, $lng, $lng, $lat]);
            setFlash('success', "Toko baru \"$nama\" berhasil ditambahkan ke database GIS dan langsung tampil di aplikasi mobile!");
        }
        header('Location: restaurants.php');
        exit;
    }

    if ($action === 'delete') {
        $id = (int) ($_POST['restaurant_id'] ?? 0);
        if ($id > 0) {
            $stmt = $pdo->prepare('DELETE FROM restaurants WHERE restaurant_id = ?');
            $stmt->execute([$id]);
            setFlash('success', 'Toko beserta menu terkait berhasil dihapus.');
        }
        header('Location: restaurants.php');
        exit;
    }
}

$editId = isset($_GET['edit']) ? (int) $_GET['edit'] : 0;
$editResto = null;
if ($editId > 0) {
    $stmt = $pdo->prepare('SELECT * FROM restaurants WHERE restaurant_id = ? LIMIT 1');
    $stmt->execute([$editId]);
    $editResto = $stmt->fetch() ?: null;
}

$restaurants = $pdo->query(
    'SELECT r.*,
            (SELECT COUNT(*) FROM foods f WHERE f.restaurant_id = r.restaurant_id) AS menu_count
     FROM restaurants r
     ORDER BY r.restaurant_id DESC'
)->fetchAll();

$formLat = $editResto ? (float) $editResto['latitude'] : UNLA_LAT;
$formLng = $editResto ? (float) $editResto['longitude'] : UNLA_LNG;

renderAdminHeader('Toko & Koordinat GIS', 'restaurants', $admin, true);
?>

<div class="grid grid-cols-1 xl:grid-cols-12 gap-6">
  <!-- Form Tambah / Edit Toko + Map Picker -->
  <section class="xl:col-span-5 bg-surface rounded-2xl border border-border p-5 shadow-sm space-y-4 h-fit">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-base font-bold text-text-primary">
          <?= $editResto ? 'Edit Data Toko GIS' : 'Tambah Toko / Restoran Baru' ?>
        </h2>
        <p class="text-xs text-text-secondary">Klik langsung pada peta Bandung untuk memilih koordinat toko</p>
      </div>
      <?php if ($editResto): ?>
        <a href="restaurants.php" class="text-xs font-semibold text-primary-light hover:underline">Batal Edit</a>
      <?php endif; ?>
    </div>

    <div id="picker-map" class="w-full h-[230px] rounded-xl border border-border z-0"></div>

    <form method="POST" class="space-y-3.5">
      <input type="hidden" name="action" value="save" />
      <input type="hidden" name="restaurant_id" value="<?= $editResto ? (int) $editResto['restaurant_id'] : 0 ?>" />

      <div>
        <label class="block text-xs font-semibold text-text-primary mb-1">Nama Toko / Restoran</label>
        <input name="nama" required value="<?= h($editResto['nama'] ?? '') ?>"
               placeholder="Contoh: Warung Nasi Sunda Karapitan"
               class="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary" />
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-text-primary mb-1">Kategori</label>
          <select name="kategori" class="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary">
            <?php foreach (FOOD_CATEGORIES as $cat): ?>
              <option value="<?= h($cat) ?>" <?= ($editResto['kategori'] ?? '') === $cat ? 'selected' : '' ?>>
                <?= h($cat) ?>
              </option>
            <?php endforeach; ?>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-text-primary mb-1">Rating (1.0 - 5.0)</label>
          <input name="rating" type="number" step="0.1" min="1" max="5"
                 value="<?= h((string) ($editResto['rating'] ?? '4.8')) ?>"
                 class="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary" />
        </div>
      </div>

      <div>
        <label class="block text-xs font-semibold text-text-primary mb-1">Alamat Lengkap (Kota Bandung)</label>
        <input name="alamat" required value="<?= h($editResto['alamat'] ?? '') ?>"
               placeholder="Contoh: Jl. Karapitan No. 120, Bandung"
               class="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary" />
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-text-primary mb-1">Jam Buka</label>
          <input name="jam_buka" value="<?= h($editResto['jam_buka'] ?? '09.00 - 21.00') ?>"
                 class="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-text-primary mb-1">URL Foto (Opsional)</label>
          <input name="foto_url" value="<?= h($editResto['foto_url'] ?? '') ?>"
                 placeholder="Kosongkan untuk foto default"
                 class="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary" />
        </div>
      </div>

      <div class="rounded-xl bg-primary-tint/60 border border-border p-3 space-y-2">
        <div class="text-xs font-semibold text-primary">Koordinat Spasial (WGS84)</div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[11px] font-medium text-text-secondary mb-1">Latitude</label>
            <input id="input-lat" name="latitude" required value="<?= h((string) $formLat) ?>"
                   class="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 font-mono text-xs focus:border-primary focus:ring-1 focus:ring-primary" />
          </div>
          <div>
            <label class="block text-[11px] font-medium text-text-secondary mb-1">Longitude</label>
            <input id="input-lng" name="longitude" required value="<?= h((string) $formLng) ?>"
                   class="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 font-mono text-xs focus:border-primary focus:ring-1 focus:ring-primary" />
          </div>
        </div>
      </div>

      <button type="submit" class="w-full rounded-xl bg-primary hover:bg-primary-light text-white font-semibold text-sm py-3 transition-colors">
        <?= $editResto ? 'Simpan Perubahan Toko' : 'Tambah Toko ke Database GIS' ?>
      </button>
    </form>
  </section>

  <!-- Daftar Toko -->
  <section class="xl:col-span-7 bg-surface rounded-2xl border border-border shadow-sm overflow-hidden">
    <div class="px-5 py-4 border-b border-border flex items-center justify-between">
      <div>
        <h2 class="text-base font-bold text-text-primary">Daftar Toko Terdaftar (<?= count($restaurants) ?>)</h2>
        <p class="text-xs text-text-secondary">Setiap penambahan/perubahan di sini langsung tampil di aplikasi HP pengguna</p>
      </div>
    </div>

    <div class="divide-y divide-border">
      <?php foreach ($restaurants as $r): ?>
        <div class="p-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:bg-canvas/60">
          <img src="<?= h($r['foto_url']) ?>" alt="<?= h($r['nama']) ?>"
               class="w-16 h-16 rounded-xl object-cover bg-canvas border border-border shrink-0" />
          <div class="flex-1 min-w-0 space-y-0.5">
            <div class="flex items-center gap-2 flex-wrap">
              <h3 class="text-sm font-bold text-text-primary"><?= h($r['nama']) ?></h3>
              <span class="px-2 py-0.5 rounded-full bg-primary-tint text-primary text-[11px] font-semibold">
                <?= h($r['kategori']) ?>
              </span>
              <span class="text-xs font-semibold text-accent-warm">★ <?= number_format((float) $r['rating'], 1) ?></span>
            </div>
            <p class="text-xs text-text-secondary"><?= h($r['alamat']) ?> • <?= h($r['jam_buka']) ?></p>
            <div class="flex items-center gap-3 text-[11px] font-mono text-primary-light pt-0.5">
              <span><?= number_format((float) $r['latitude'], 5) ?>, <?= number_format((float) $r['longitude'], 5) ?></span>
              <span class="font-sans text-text-secondary">• <?= (int) $r['menu_count'] ?> menu</span>
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <a href="menus.php?restaurant_id=<?= (int) $r['restaurant_id'] ?>"
               class="px-3 py-1.5 rounded-lg bg-primary-tint text-primary text-xs font-semibold hover:bg-primary hover:text-white transition-colors">
              Menu
            </a>
            <a href="restaurants.php?edit=<?= (int) $r['restaurant_id'] ?>"
               class="px-3 py-1.5 rounded-lg bg-canvas border border-border text-text-primary text-xs font-semibold hover:border-primary">
              Edit
            </a>
            <form method="POST" onsubmit="return confirm('Hapus toko <?= h($r['nama']) ?> beserta seluruh menunya?');">
              <input type="hidden" name="action" value="delete" />
              <input type="hidden" name="restaurant_id" value="<?= (int) $r['restaurant_id'] ?>" />
              <button type="submit" class="px-3 py-1.5 rounded-lg bg-danger-tint text-danger text-xs font-semibold hover:bg-danger hover:text-white transition-colors">
                Hapus
              </button>
            </form>
          </div>
        </div>
      <?php endforeach; ?>
    </div>
  </section>
</div>

<script>
  const latInput = document.getElementById('input-lat');
  const lngInput = document.getElementById('input-lng');
  const startLat = parseFloat(latInput.value) || <?= UNLA_LAT ?>;
  const startLng = parseFloat(lngInput.value) || <?= UNLA_LNG ?>;

  const pickerMap = L.map('picker-map').setView([startLat, startLng], 14);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap'
  }).addTo(pickerMap);

  let pickedMarker = L.marker([startLat, startLng], { draggable: true }).addTo(pickerMap);

  function updateInputs(lat, lng) {
    latInput.value = lat.toFixed(6);
    lngInput.value = lng.toFixed(6);
  }

  pickerMap.on('click', (e) => {
    pickedMarker.setLatLng(e.latlng);
    updateInputs(e.latlng.lat, e.latlng.lng);
  });

  pickedMarker.on('dragend', () => {
    const pos = pickedMarker.getLatLng();
    updateInputs(pos.lat, pos.lng);
  });
</script>

<?php renderAdminFooter(); ?>
