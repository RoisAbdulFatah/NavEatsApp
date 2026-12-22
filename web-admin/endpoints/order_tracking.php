<?php
declare(strict_types=1);

require_once __DIR__ . '/_bootstrap.php';

$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $orderId = (int) ($_GET['order_id'] ?? 0);
    if ($orderId <= 0) {
        jsonResponse(['ok' => false, 'error' => 'Parameter order_id wajib diisi.'], 400);
    }
    $stmt = $pdo->prepare(
        'SELECT * FROM delivery_locations WHERE order_id = ? ORDER BY delivery_id ASC'
    );
    $stmt->execute([$orderId]);
    $locs = array_map(static function (array $l): array {
        $l['delivery_id'] = (int) $l['delivery_id'];
        $l['order_id'] = (int) $l['order_id'];
        $l['latitude'] = (float) $l['latitude'];
        $l['longitude'] = (float) $l['longitude'];
        return $l;
    }, $stmt->fetchAll());

    jsonResponse(['ok' => true, 'locations' => $locs]);
}

if ($method === 'POST') {
    $body = getJsonBody();
    $action = (string) ($body['action'] ?? '');
    $orderId = (int) ($body['order_id'] ?? 0);

    if ($orderId <= 0) {
        jsonResponse(['ok' => false, 'error' => 'order_id wajib diisi.'], 400);
    }

    if ($action === 'status') {
        $status = (string) ($body['status'] ?? '');
        $allowed = ['Dikonfirmasi', 'Dimasak', 'Diantar', 'Selesai'];
        if (!in_array($status, $allowed, true)) {
            jsonResponse(['ok' => false, 'error' => 'Status tidak valid.'], 400);
        }
        $stmt = $pdo->prepare('UPDATE orders SET status = ? WHERE order_id = ?');
        $stmt->execute([$status, $orderId]);
        jsonResponse(['ok' => true, 'order_id' => $orderId, 'status' => $status]);
    }

    if ($action === 'location') {
        $lat = (float) ($body['latitude'] ?? 0);
        $lng = (float) ($body['longitude'] ?? 0);
        $stmt = $pdo->prepare(
            'INSERT INTO delivery_locations (order_id, latitude, longitude, timestamp)
             VALUES (?, ?, ?, NOW())
             RETURNING delivery_id'
        );
        $stmt->execute([$orderId, $lat, $lng]);
        jsonResponse(['ok' => true, 'delivery_id' => (int) $stmt->fetchColumn()]);
    }

    jsonResponse(['ok' => false, 'error' => 'Action tidak dikenali.'], 400);
}

jsonResponse(['ok' => false, 'error' => 'Method tidak diizinkan.'], 405);
