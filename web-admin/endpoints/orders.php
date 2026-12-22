<?php
declare(strict_types=1);

require_once __DIR__ . '/_bootstrap.php';

$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

function castOrderRow(array $row): array
{
    $intFields = [
        'order_id', 'user_id', 'restaurant_id', 'courier_id',
        'ongkir', 'biaya_layanan', 'total', 'item_count',
    ];
    foreach ($intFields as $f) {
        if (isset($row[$f])) {
            $row[$f] = (int) $row[$f];
        }
    }
    $floatFields = [
        'tujuan_lat', 'tujuan_lng', 'jarak_km',
        'restaurant_lat', 'restaurant_lng', 'courier_rating',
    ];
    foreach ($floatFields as $f) {
        if (isset($row[$f])) {
            $row[$f] = (float) $row[$f];
        }
    }
    return $row;
}

if ($method === 'GET') {
    $orderId = (int) ($_GET['order_id'] ?? 0);
    if ($orderId > 0) {
        $stmt = $pdo->prepare(
            'SELECT
                o.*,
                r.nama AS restaurant_name,
                r.alamat AS restaurant_address,
                r.latitude AS restaurant_lat,
                r.longitude AS restaurant_lng,
                r.foto_url AS restaurant_photo,
                c.nama AS courier_name,
                c.nomor_telepon AS courier_phone,
                c.plat_kendaraan AS courier_plate,
                c.rating AS courier_rating,
                c.foto_url AS courier_photo,
                COALESCE((SELECT SUM(od.jumlah) FROM order_details od WHERE od.order_id = o.order_id), 0) AS item_count
             FROM orders o
             JOIN restaurants r ON r.restaurant_id = o.restaurant_id
             JOIN couriers c ON c.courier_id = o.courier_id
             WHERE o.order_id = ? LIMIT 1'
        );
        $stmt->execute([$orderId]);
        $order = $stmt->fetch();
        if (!$order) {
            jsonResponse(['ok' => false, 'error' => 'Pesanan tidak ditemukan.'], 404);
        }

        $itemStmt = $pdo->prepare(
            'SELECT od.*, f.nama_makanan, f.foto_url
             FROM order_details od
             JOIN foods f ON f.food_id = od.food_id
             WHERE od.order_id = ?'
        );
        $itemStmt->execute([$orderId]);
        $items = array_map(static function (array $it): array {
            $it['detail_id'] = (int) $it['detail_id'];
            $it['order_id'] = (int) $it['order_id'];
            $it['food_id'] = (int) $it['food_id'];
            $it['jumlah'] = (int) $it['jumlah'];
            $it['harga'] = (int) $it['harga'];
            return $it;
        }, $itemStmt->fetchAll());

        $order = castOrderRow($order);
        $order['items'] = $items;
        jsonResponse(['ok' => true, 'order' => $order]);
    }

    $userId = (int) ($_GET['user_id'] ?? 0);
    if ($userId <= 0) {
        jsonResponse(['ok' => false, 'error' => 'Parameter user_id wajib diisi.'], 400);
    }

    $stmt = $pdo->prepare(
        'SELECT
            o.*,
            r.nama AS restaurant_name,
            r.alamat AS restaurant_address,
            r.latitude AS restaurant_lat,
            r.longitude AS restaurant_lng,
            r.foto_url AS restaurant_photo,
            c.nama AS courier_name,
            c.nomor_telepon AS courier_phone,
            c.plat_kendaraan AS courier_plate,
            c.rating AS courier_rating,
            c.foto_url AS courier_photo,
            COALESCE((SELECT SUM(od.jumlah) FROM order_details od WHERE od.order_id = o.order_id), 0) AS item_count
         FROM orders o
         JOIN restaurants r ON r.restaurant_id = o.restaurant_id
         JOIN couriers c ON c.courier_id = o.courier_id
         WHERE o.user_id = ?
         ORDER BY o.order_id DESC'
    );
    $stmt->execute([$userId]);
    $orders = array_map('castOrderRow', $stmt->fetchAll());
    jsonResponse(['ok' => true, 'orders' => $orders]);
}

if ($method === 'POST') {
    $body = getJsonBody();
    $userId = (int) ($body['user_id'] ?? 0);
    $restaurantId = (int) ($body['restaurant_id'] ?? 0);
    $items = is_array($body['items'] ?? null) ? $body['items'] : [];
    $alamat = trim((string) ($body['alamat_pengiriman'] ?? 'Universitas Langlangbuana Bandung'));
    $tujuanLat = (float) ($body['tujuan_lat'] ?? UNLA_LAT);
    $tujuanLng = (float) ($body['tujuan_lng'] ?? UNLA_LNG);
    $jarakKm = (float) ($body['jarak_km'] ?? 1.0);
    $ongkir = (int) ($body['ongkir'] ?? 4000);
    $biayaLayanan = (int) ($body['biaya_layanan'] ?? 1000);
    $metodeBayar = trim((string) ($body['metode_bayar'] ?? 'QRIS (Simulasi)'));
    $catatan = trim((string) ($body['catatan'] ?? ''));

    if ($userId <= 0 || $restaurantId <= 0 || count($items) === 0) {
        jsonResponse(['ok' => false, 'error' => 'Data pesanan tidak lengkap.'], 400);
    }

    $restoStmt = $pdo->prepare('SELECT * FROM restaurants WHERE restaurant_id = ? LIMIT 1');
    $restoStmt->execute([$restaurantId]);
    $resto = $restoStmt->fetch();
    if (!$resto) {
        jsonResponse(['ok' => false, 'error' => 'Restoran tidak ditemukan.'], 404);
    }

    $couriers = $pdo->query('SELECT courier_id FROM couriers')->fetchAll();
    if (!$couriers) {
        jsonResponse(['ok' => false, 'error' => 'Data kurir belum tersedia.'], 500);
    }
    $chosenCourierId = (int) $couriers[array_rand($couriers)]['courier_id'];

    $subtotal = 0;
    $validatedItems = [];
    $foodStmt = $pdo->prepare('SELECT food_id, harga FROM foods WHERE food_id = ? LIMIT 1');
    foreach ($items as $it) {
        $fid = (int) ($it['food_id'] ?? 0);
        $qty = max(1, (int) ($it['jumlah'] ?? 1));
        $foodStmt->execute([$fid]);
        $foodRow = $foodStmt->fetch();
        if ($foodRow) {
            $harga = (int) $foodRow['harga'];
            $subtotal += $harga * $qty;
            $validatedItems[] = ['food_id' => $fid, 'jumlah' => $qty, 'harga' => $harga];
        }
    }

    if (count($validatedItems) === 0) {
        jsonResponse(['ok' => false, 'error' => 'Item makanan tidak valid.'], 400);
    }

    $total = $subtotal + $ongkir + $biayaLayanan;
    $orderCode = 'NV-' . random_int(1050, 9999);

    $pdo->beginTransaction();
    try {
        $insOrder = $pdo->prepare(
            "INSERT INTO orders
             (order_code, user_id, restaurant_id, courier_id, tanggal, alamat_pengiriman,
              tujuan_lat, tujuan_lng, jarak_km, ongkir, biaya_layanan, total, metode_bayar, status, catatan)
             VALUES (?, ?, ?, ?, NOW(), ?, ?, ?, ?, ?, ?, ?, ?, 'Dikonfirmasi', ?)
             RETURNING order_id"
        );
        $insOrder->execute([
            $orderCode,
            $userId,
            $restaurantId,
            $chosenCourierId,
            $alamat,
            $tujuanLat,
            $tujuanLng,
            $jarakKm,
            $ongkir,
            $biayaLayanan,
            $total,
            $metodeBayar,
            $catatan,
        ]);
        $orderId = (int) $insOrder->fetchColumn();

        $insDetail = $pdo->prepare(
            'INSERT INTO order_details (order_id, food_id, jumlah, harga) VALUES (?, ?, ?, ?)'
        );
        foreach ($validatedItems as $vi) {
            $insDetail->execute([$orderId, $vi['food_id'], $vi['jumlah'], $vi['harga']]);
        }

        $insLoc = $pdo->prepare(
            'INSERT INTO delivery_locations (order_id, latitude, longitude, timestamp) VALUES (?, ?, ?, NOW())'
        );
        $insLoc->execute([$orderId, (float) $resto['latitude'], (float) $resto['longitude']]);

        $pdo->commit();
        jsonResponse([
            'ok' => true,
            'order_id' => $orderId,
            'order_code' => $orderCode,
            'total' => $total,
        ], 201);
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
}

jsonResponse(['ok' => false, 'error' => 'Method tidak diizinkan.'], 405);
