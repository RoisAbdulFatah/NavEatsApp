<?php
declare(strict_types=1);

require_once __DIR__ . '/_bootstrap.php';

$pdo = getDB();

$id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
if ($id > 0) {
    $stmt = $pdo->prepare('SELECT * FROM restaurants WHERE restaurant_id = ? LIMIT 1');
    $stmt->execute([$id]);
    $resto = $stmt->fetch();
    if (!$resto) {
        jsonResponse(['ok' => false, 'error' => 'Restoran tidak ditemukan.'], 404);
    }
    $resto['restaurant_id'] = (int) $resto['restaurant_id'];
    $resto['rating'] = (float) $resto['rating'];
    $resto['latitude'] = (float) $resto['latitude'];
    $resto['longitude'] = (float) $resto['longitude'];
    jsonResponse(['ok' => true, 'restaurant' => $resto]);
}

$q = trim((string) ($_GET['q'] ?? ''));
if ($q !== '') {
    $pattern = '%' . strtolower($q) . '%';
    $stmt = $pdo->prepare(
        'SELECT DISTINCT r.restaurant_id
         FROM restaurants r
         LEFT JOIN foods f ON f.restaurant_id = r.restaurant_id AND f.is_available = 1
         WHERE LOWER(r.nama) LIKE ?
            OR LOWER(r.kategori) LIKE ?
            OR LOWER(r.alamat) LIKE ?
            OR LOWER(f.nama_makanan) LIKE ?'
    );
    $stmt->execute([$pattern, $pattern, $pattern, $pattern]);
    $ids = array_map(static fn($row) => (int) $row['restaurant_id'], $stmt->fetchAll());
    jsonResponse(['ok' => true, 'restaurant_ids' => $ids]);
}

$rows = $pdo->query('SELECT * FROM restaurants ORDER BY rating DESC, nama ASC')->fetchAll();
$restaurants = array_map(static function (array $r): array {
    $r['restaurant_id'] = (int) $r['restaurant_id'];
    $r['rating'] = (float) $r['rating'];
    $r['latitude'] = (float) $r['latitude'];
    $r['longitude'] = (float) $r['longitude'];
    return $r;
}, $rows);

jsonResponse(['ok' => true, 'restaurants' => $restaurants]);
