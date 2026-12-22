<?php
declare(strict_types=1);

require_once __DIR__ . '/_bootstrap.php';

$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$action = $_GET['action'] ?? '';

if ($method === 'GET' && $action === 'me') {
    $userId = (int) ($_GET['user_id'] ?? 0);
    if ($userId <= 0) {
        jsonResponse(['ok' => false, 'user' => null], 400);
    }
    $stmt = $pdo->prepare(
        'SELECT user_id, nama, email, role, created_at FROM users WHERE user_id = ? LIMIT 1'
    );
    $stmt->execute([$userId]);
    $user = $stmt->fetch();
    if (!$user) {
        jsonResponse(['ok' => false, 'user' => null], 404);
    }
    $user['user_id'] = (int) $user['user_id'];
    jsonResponse(['ok' => true, 'user' => $user]);
}

if ($method !== 'POST') {
    jsonResponse(['ok' => false, 'error' => 'Method tidak diizinkan.'], 405);
}

$body = getJsonBody();
$action = (string) ($body['action'] ?? $action);

if ($action === 'login') {
    $email = strtolower(trim((string) ($body['email'] ?? '')));
    $password = (string) ($body['password'] ?? '');

    if ($email === '' || $password === '') {
        jsonResponse(['ok' => false, 'error' => 'Email dan kata sandi wajib diisi.'], 400);
    }

    $stmt = $pdo->prepare(
        'SELECT user_id, nama, email, password_hash, role, created_at
         FROM users WHERE LOWER(email) = ? LIMIT 1'
    );
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if (!$user || !hash_equals((string) $user['password_hash'], hashAppPassword($password))) {
        jsonResponse(['ok' => false, 'error' => 'Email atau kata sandi tidak cocok.'], 401);
    }

    // Sesuai aturan dosen: Admin hanya boleh diakses melalui Website Admin PHP
    if ($user['role'] === 'Admin Demo') {
        jsonResponse([
            'ok' => false,
            'error' => 'Akun Admin hanya dapat diakses melalui Website Admin NavEats (browser), bukan dari aplikasi mobile.',
        ], 403);
    }

    unset($user['password_hash']);
    $user['user_id'] = (int) $user['user_id'];

    jsonResponse(['ok' => true, 'user' => $user]);
}

if ($action === 'register') {
    $nama = trim((string) ($body['nama'] ?? ''));
    $email = strtolower(trim((string) ($body['email'] ?? '')));
    $password = (string) ($body['password'] ?? '');

    if ($nama === '' || $email === '' || $password === '') {
        jsonResponse(['ok' => false, 'error' => 'Nama, email, dan kata sandi wajib diisi.'], 400);
    }
    if (strlen($password) < 6) {
        jsonResponse(['ok' => false, 'error' => 'Kata sandi minimal 6 karakter.'], 400);
    }

    $check = $pdo->prepare('SELECT user_id FROM users WHERE LOWER(email) = ? LIMIT 1');
    $check->execute([$email]);
    if ($check->fetch()) {
        jsonResponse([
            'ok' => false,
            'error' => 'Email sudah terdaftar. Silakan masuk atau gunakan email lain.',
        ], 409);
    }

    $ins = $pdo->prepare(
        "INSERT INTO users (nama, email, password_hash, role, created_at)
         VALUES (?, ?, ?, 'Pelanggan', NOW())
         RETURNING user_id"
    );
    $ins->execute([$nama, $email, hashAppPassword($password)]);
    $newId = (int) $ins->fetchColumn();

    $stmt = $pdo->prepare(
        'SELECT user_id, nama, email, role, created_at FROM users WHERE user_id = ? LIMIT 1'
    );
    $stmt->execute([$newId]);
    $created = $stmt->fetch();
    $created['user_id'] = (int) $created['user_id'];

    jsonResponse(['ok' => true, 'user' => $created], 201);
}

jsonResponse(['ok' => false, 'error' => 'Action tidak valid.'], 400);
