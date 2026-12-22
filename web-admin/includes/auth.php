<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

const FOOD_CATEGORIES = [
    'Nasi & Ayam',
    'Mie & Bakso',
    'Cepat Saji',
    'Kopi & Minuman',
    'Jajanan',
];

const ORDER_STATUSES = [
    'Dikonfirmasi',
    'Dimasak',
    'Diantar',
    'Selesai',
];

const ADMIN_COOKIE_NAME = 'naveats_admin_session';
const FLASH_COOKIE_NAME = 'naveats_admin_flash';

function getAppSecret(): string
{
    $secret = (string) (getenv('APP_SECRET') ?: getenv('DATABASE_URL') ?: (DB_HOST . DB_NAME . DB_PASS));
    return hash('sha256', 'naveats_cookie_hmac_' . $secret);
}

function isHttpsRequest(): bool
{
    if (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') {
        return true;
    }
    return strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https';
}

function signCookiePayload(array $data): string
{
    $encoded = rtrim(strtr(base64_encode((string) json_encode($data, JSON_UNESCAPED_UNICODE)), '+/', '-_'), '=');
    $sig = hash_hmac('sha256', $encoded, getAppSecret());
    return $encoded . '.' . $sig;
}

function verifyCookiePayload(?string $token): ?array
{
    if (!$token || !str_contains($token, '.')) {
        return null;
    }
    [$encoded, $sig] = explode('.', $token, 2);
    $expected = hash_hmac('sha256', $encoded, getAppSecret());
    if (!hash_equals($expected, $sig)) {
        return null;
    }
    $padded = str_pad(strtr($encoded, '-_', '+/'), strlen($encoded) % 4 === 0 ? strlen($encoded) : strlen($encoded) + 4 - (strlen($encoded) % 4), '=');
    $decoded = json_decode((string) base64_decode($padded), true);
    return is_array($decoded) ? $decoded : null;
}

function h(?string $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

function formatRupiah(int|float $amount): string
{
    return 'Rp ' . number_format((float) $amount, 0, ',', '.');
}

function setFlash(string $type, string $message): void
{
    $payload = signCookiePayload(['type' => $type, 'message' => $message]);
    setcookie(FLASH_COOKIE_NAME, $payload, [
        'expires' => time() + 120,
        'path' => '/',
        'secure' => isHttpsRequest(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function getFlash(): ?array
{
    $raw = $_COOKIE[FLASH_COOKIE_NAME] ?? null;
    if (!is_string($raw)) {
        return null;
    }
    setcookie(FLASH_COOKIE_NAME, '', [
        'expires' => time() - 3600,
        'path' => '/',
        'secure' => isHttpsRequest(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    unset($_COOKIE[FLASH_COOKIE_NAME]);
    return verifyCookiePayload($raw);
}

function setAdminSession(array $adminUser): void
{
    $adminUser['exp'] = time() + (60 * 60 * 12); // berlaku 12 jam
    $token = signCookiePayload($adminUser);
    setcookie(ADMIN_COOKIE_NAME, $token, [
        'expires' => $adminUser['exp'],
        'path' => '/',
        'secure' => isHttpsRequest(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function clearAdminSession(): void
{
    setcookie(ADMIN_COOKIE_NAME, '', [
        'expires' => time() - 3600,
        'path' => '/',
        'secure' => isHttpsRequest(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    unset($_COOKIE[ADMIN_COOKIE_NAME]);
}

function currentAdmin(): ?array
{
    $raw = $_COOKIE[ADMIN_COOKIE_NAME] ?? null;
    if (!is_string($raw)) {
        return null;
    }
    $data = verifyCookiePayload($raw);
    if (!$data || (int) ($data['exp'] ?? 0) < time()) {
        return null;
    }
    return $data;
}

function requireAdminLogin(): array
{
    $admin = currentAdmin();
    if (!$admin) {
        header('Location: /login.php');
        exit;
    }
    return $admin;
}

function statusBadgeClass(string $status): string
{
    return match ($status) {
        'Selesai' => 'bg-success-tint text-success border-success/20',
        'Diantar' => 'bg-primary text-white border-primary',
        'Dimasak' => 'bg-amber-50 text-accent-warm border-amber-200',
        default => 'bg-primary-tint text-primary border-primary/15',
    };
}
