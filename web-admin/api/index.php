<?php
declare(strict_types=1);

/**
 * Front-controller tunggal untuk Vercel Serverless PHP (vercel-php@0.7.4).
 * Merutekan seluruh halaman Web Admin PHP & REST API JSON Mobile (/api/*.php)
 * agar berjalan cepat dalam 1 serverless function tanpa batas fungsi.
 */
$requestPath = parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH);
$path = '/' . trim((string) $requestPath, '/');

$root = dirname(__DIR__);

// Route REST API Mobile (/api/...)
$apiRoutes = [
    '/api/health.php' => $root . '/endpoints/health.php',
    '/api/health' => $root . '/endpoints/health.php',
    '/api/auth.php' => $root . '/endpoints/auth.php',
    '/api/auth' => $root . '/endpoints/auth.php',
    '/api/restaurants.php' => $root . '/endpoints/restaurants.php',
    '/api/restaurants' => $root . '/endpoints/restaurants.php',
    '/api/foods.php' => $root . '/endpoints/foods.php',
    '/api/foods' => $root . '/endpoints/foods.php',
    '/api/orders.php' => $root . '/endpoints/orders.php',
    '/api/orders' => $root . '/endpoints/orders.php',
    '/api/order_tracking.php' => $root . '/endpoints/order_tracking.php',
    '/api/order_tracking' => $root . '/endpoints/order_tracking.php',
    '/api/stats.php' => $root . '/endpoints/stats.php',
    '/api/stats' => $root . '/endpoints/stats.php',
];

if (isset($apiRoutes[$path])) {
    require $apiRoutes[$path];
    exit;
}

// Route Halaman Web Admin PHP
$pageRoutes = [
    '/' => $root . '/index.php',
    '/index.php' => $root . '/index.php',
    '/login' => $root . '/login.php',
    '/login.php' => $root . '/login.php',
    '/logout' => $root . '/logout.php',
    '/logout.php' => $root . '/logout.php',
    '/restaurants' => $root . '/restaurants.php',
    '/restaurants.php' => $root . '/restaurants.php',
    '/menus' => $root . '/menus.php',
    '/menus.php' => $root . '/menus.php',
    '/orders' => $root . '/orders.php',
    '/orders.php' => $root . '/orders.php',
];

if (isset($pageRoutes[$path])) {
    require $pageRoutes[$path];
    exit;
}

http_response_code(404);
header('Content-Type: application/json; charset=utf-8');
echo json_encode([
    'ok' => false,
    'error' => 'Endpoint atau halaman tidak ditemukan: ' . $path,
], JSON_UNESCAPED_UNICODE);
