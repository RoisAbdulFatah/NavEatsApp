<?php
declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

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
    $_SESSION['flash'] = ['type' => $type, 'message' => $message];
}

function getFlash(): ?array
{
    if (!isset($_SESSION['flash'])) {
        return null;
    }
    $flash = $_SESSION['flash'];
    unset($_SESSION['flash']);
    return $flash;
}

function currentAdmin(): ?array
{
    return $_SESSION['admin_user'] ?? null;
}

function requireAdminLogin(): array
{
    $admin = currentAdmin();
    if (!$admin) {
        header('Location: login.php');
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
