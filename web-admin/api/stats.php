<?php
declare(strict_types=1);

require_once __DIR__ . '/_bootstrap.php';

$pdo = getDB();
$userLat = isset($_GET['lat']) ? (float) $_GET['lat'] : UNLA_LAT;
$userLng = isset($_GET['lng']) ? (float) $_GET['lng'] : UNLA_LNG;
$userId = isset($_GET['user_id']) ? (int) $_GET['user_id'] : 0;

$restaurants = $pdo->query('SELECT latitude, longitude FROM restaurants')->fetchAll();
$totalFoods = (int) $pdo->query('SELECT COUNT(*) FROM foods WHERE is_available = 1')->fetchColumn();

if ($userId > 0) {
    $txStmt = $pdo->prepare('SELECT COUNT(*) FROM orders WHERE user_id = ?');
    $txStmt->execute([$userId]);
    $totalTransactions = (int) $txStmt->fetchColumn();
} else {
    $totalTransactions = (int) $pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn();
}

$catRows = $pdo->query(
    'SELECT kategori, COUNT(*) AS count
     FROM restaurants
     GROUP BY kategori
     ORDER BY count DESC, kategori ASC'
)->fetchAll();

$catDist = array_map(static fn(array $r) => [
    'kategori' => (string) $r['kategori'],
    'count' => (int) $r['count'],
], $catRows);

$sumDist = 0.0;
foreach ($restaurants as $r) {
    $sumDist += calculateHaversineKm($userLat, $userLng, (float) $r['latitude'], (float) $r['longitude']);
}
$avgDist = count($restaurants) > 0 ? round($sumDist / count($restaurants), 1) : 0.0;

jsonResponse([
    'ok' => true,
    'stats' => [
        'totalRestaurants' => count($restaurants),
        'totalFoods' => $totalFoods,
        'totalTransactions' => $totalTransactions,
        'averageDistanceKm' => $avgDist,
        'categoryDistribution' => $catDist,
    ],
]);
