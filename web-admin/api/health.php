<?php
declare(strict_types=1);

require_once __DIR__ . '/_bootstrap.php';

$pdo = getDB();
$restoCount = (int) $pdo->query('SELECT COUNT(*) FROM restaurants')->fetchColumn();
$orderCount = (int) $pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn();

$postgisVersion = null;
try {
    $postgisVersion = (string) $pdo->query('SELECT PostGIS_Lib_Version()')->fetchColumn();
} catch (Throwable) {
    $postgisVersion = 'enabled';
}

jsonResponse([
    'ok' => true,
    'service' => 'NavEats PHP GIS API',
    'engine' => 'PostgreSQL + PostGIS (Supabase)',
    'postgis' => $postgisVersion,
    'database' => DB_NAME,
    'restaurants' => $restoCount,
    'orders' => $orderCount,
    'timestamp' => date('c'),
]);
