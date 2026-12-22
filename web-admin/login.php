<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';

if (currentAdmin()) {
    header('Location: index.php');
    exit;
}

$error = null;
$emailInput = '';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $emailInput = strtolower(trim((string) ($_POST['email'] ?? '')));
    $password = (string) ($_POST['password'] ?? '');

    if ($emailInput === '' || $password === '') {
        $error = 'Email dan kata sandi wajib diisi.';
    } else {
        try {
            $pdo = getDB();
            $stmt = $pdo->prepare(
                'SELECT user_id, nama, email, password_hash, role FROM users WHERE LOWER(email) = ? LIMIT 1'
            );
            $stmt->execute([$emailInput]);
            $user = $stmt->fetch();

            if (!$user || !hash_equals((string) $user['password_hash'], hashAppPassword($password))) {
                $error = 'Email atau kata sandi salah.';
            } elseif ($user['role'] !== 'Admin Demo') {
                $error = 'Akun Pelanggan tidak memiliki akses ke Web Admin. Gunakan aplikasi Mobile Android.';
            } else {
                $_SESSION['admin_user'] = [
                    'user_id' => (int) $user['user_id'],
                    'nama' => (string) $user['nama'],
                    'email' => (string) $user['email'],
                    'role' => (string) $user['role'],
                ];
                header('Location: index.php');
                exit;
            }
        } catch (Throwable $e) {
            $error = 'Gagal terhubung ke PostgreSQL Supabase. Periksa konfigurasi DATABASE_URL / Session Pooler. (' . $e->getMessage() . ')';
        }
    }
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Login Admin — NavEats GIS</title>
  <script src="https://cdn.tailwindcss.com?plugins=forms"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            primary: '#0F2942',
            'primary-light': '#1E4E79',
            'primary-tint': '#EAF1F8',
            canvas: '#F7F9FC',
            surface: '#FFFFFF',
            border: '#E2E8F0',
            'text-primary': '#0B1B2B',
            'text-secondary': '#5A6B7C',
            danger: '#DC2626',
            'danger-tint': '#FEE2E2',
          },
          fontFamily: {
            sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
            mono: ['"Spline Sans Mono"', 'monospace'],
          },
        },
      },
    };
  </script>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Spline+Sans+Mono:wght@500&display=swap" rel="stylesheet" />
</head>
<body class="min-h-screen bg-canvas text-text-primary font-sans antialiased flex items-center justify-center p-4">
  <div class="w-full max-w-md space-y-6">
    <div class="text-center space-y-2">
      <div class="w-16 h-16 mx-auto rounded-full bg-primary text-white flex items-center justify-center shadow-lg shadow-primary/20">
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path d="M16 3C10.477 3 6 7.477 6 13C6 20.25 16 29 16 29C16 29 26 20.25 26 13C26 7.477 21.523 3 16 3Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
          <path d="M13 9V14M13 14V18M11 9V12.5C11 13.328 11.672 14 12.5 14H13.5C14.328 14 15 13.328 15 12.5V9M19 9V18M19 9C20.105 9 21 9.895 21 11V13H19" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>
      <h1 class="text-2xl font-bold tracking-tight text-text-primary">NavEats Web Admin</h1>
      <p class="text-sm text-text-secondary">Panel Manajemen GIS, Toko, Menu &amp; Pesanan Kota Bandung</p>
    </div>

    <div class="bg-surface rounded-2xl border border-border p-6 shadow-sm space-y-5">
      <?php if ($error): ?>
        <div class="rounded-xl bg-danger-tint border border-red-200 px-4 py-3 text-xs font-medium text-danger">
          <?= h($error) ?>
        </div>
      <?php endif; ?>

      <form method="POST" class="space-y-4">
        <div class="space-y-1.5">
          <label for="email" class="block text-xs font-semibold text-text-primary">Email Admin</label>
          <input id="email" name="email" type="email" required value="<?= h($emailInput) ?>"
                 placeholder="admin@unla.ac.id"
                 class="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-text-primary focus:border-primary focus:ring-1 focus:ring-primary" />
        </div>

        <div class="space-y-1.5">
          <label for="password" class="block text-xs font-semibold text-text-primary">Kata Sandi</label>
          <input id="password" name="password" type="password" required
                 placeholder="Masukkan kata sandi admin"
                 class="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-text-primary focus:border-primary focus:ring-1 focus:ring-primary" />
        </div>

        <button type="submit"
                class="w-full rounded-xl bg-primary hover:bg-primary-light text-white font-semibold text-sm py-3 transition-colors">
          Masuk ke Web Admin
        </button>
      </form>

      <div class="pt-3 border-t border-border text-center text-xs text-text-secondary">
        Khusus Administrator NavEats • Database PostgreSQL + PostGIS (Supabase)
      </div>
    </div>
  </div>
</body>
</html>
