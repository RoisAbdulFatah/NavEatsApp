<?php
declare(strict_types=1);

require_once __DIR__ . '/_bootstrap.php';

$pdo = getDB();
$restaurantId = (int) ($_GET['restaurant_id'] ?? 0);

if ($restaurantId <= 0) {
    jsonResponse(['ok' => false, 'error' => 'Parameter restaurant_id wajib diisi.'], 400);
}

$stmt = $pdo->prepare(
    'SELECT * FROM foods WHERE restaurant_id = ? AND is_available = 1 ORDER BY food_id ASC'
);
$stmt->execute([$restaurantId]);
$foods = array_map(static function (array $f): array {
    $f['food_id'] = (int) $f['food_id'];
    $f['restaurant_id'] = (int) $f['restaurant_id'];
    $f['harga'] = (int) $f['harga'];
    $f['is_available'] = (int) $f['is_available'];
    return $f;
}, $stmt->fetchAll());

jsonResponse(['ok' => true, 'foods' => $foods]);
