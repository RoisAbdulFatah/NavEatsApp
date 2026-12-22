<?php
declare(strict_types=1);

/**
 * Konfigurasi Database PostgreSQL + PostGIS (Supabase Cloud)
 * untuk Web Admin PHP (Render.com) & REST API Mobile Expo.
 *
 * Cara konfigurasi:
 * - Di Render.com: isi Environment Variables DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASS
 *   (atau cukup 1 variabel DATABASE_URL dari Supabase Session Pooler).
 * - Di PC lokal: salin `database.local.example.php` menjadi `database.local.php`.
 */
$localConfigFile = __DIR__ . '/database.local.php';
$dbCfg = file_exists($localConfigFile) ? (require $localConfigFile) : [];

$databaseUrl = (string) ($dbCfg['database_url'] ?? (getenv('DATABASE_URL') ?: ''));
if ($databaseUrl !== '') {
    $parts = parse_url($databaseUrl);
    define('DB_HOST', (string) ($parts['host'] ?? '127.0.0.1'));
    define('DB_PORT', (string) ($parts['port'] ?? '5432'));
    define('DB_NAME', ltrim((string) ($parts['path'] ?? '/postgres'), '/'));
    define('DB_USER', urldecode((string) ($parts['user'] ?? 'postgres')));
    define('DB_PASS', urldecode((string) ($parts['pass'] ?? '')));
} else {
    define('DB_HOST', (string) ($dbCfg['host'] ?? (getenv('DB_HOST') ?: '127.0.0.1')));
    define('DB_PORT', (string) ($dbCfg['port'] ?? (getenv('DB_PORT') ?: '5432')));
    define('DB_NAME', (string) ($dbCfg['name'] ?? (getenv('DB_NAME') ?: 'postgres')));
    define('DB_USER', (string) ($dbCfg['user'] ?? (getenv('DB_USER') ?: 'postgres')));
    define('DB_PASS', (string) ($dbCfg['pass'] ?? (getenv('DB_PASS') ?: '')));
}

define('DB_SSLMODE', (string) ($dbCfg['sslmode'] ?? (getenv('DB_SSLMODE') ?: 'require')));

const UNLA_LAT = -6.931046586202731;
const UNLA_LNG = 107.61515102494555;

function hashAppPassword(string $rawPassword): string
{
    return hash('sha256', 'naveats_salt_' . $rawPassword);
}

function getDB(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dsn = sprintf(
        'pgsql:host=%s;port=%s;dbname=%s;sslmode=%s',
        DB_HOST,
        DB_PORT,
        DB_NAME,
        DB_SSLMODE
    );

    $pdo = new PDO($dsn, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    ensureSchemaAndSeed($pdo);
    return $pdo;
}

function ensureSchemaAndSeed(PDO $pdo): void
{
    static $checked = false;
    if ($checked) {
        return;
    }
    $checked = true;

    $exists = $pdo->query("SELECT to_regclass('public.restaurants')")->fetchColumn();
    if (!$exists) {
        $schemaPath = __DIR__ . '/../database/schema_postgres.sql';
        if (file_exists($schemaPath)) {
            $sql = (string) file_get_contents($schemaPath);
            $pdo->exec($sql);
        }
    }

    $count = (int) $pdo->query('SELECT COUNT(*) FROM restaurants')->fetchColumn();
    if ($count === 0) {
        seedInitialBandungData($pdo);
    }
}

function seedInitialBandungData(PDO $pdo): void
{
    $pdo->beginTransaction();
    try {
        // 1. Users (Pelanggan & Admin)
        $users = [
            ['Mahasiswa Unla', 'mahasiswa@unla.ac.id', 'kampus2026', 'Pelanggan'],
            ['Admin NavEats', 'admin@unla.ac.id', 'admin2026', 'Admin Demo'],
        ];
        $userIds = [];
        $insUser = $pdo->prepare(
            'INSERT INTO users (nama, email, password_hash, role, created_at)
             VALUES (?, ?, ?, ?, NOW())
             RETURNING user_id'
        );
        foreach ($users as [$nama, $email, $pass, $role]) {
            $insUser->execute([$nama, $email, hashAppPassword($pass), $role]);
            $userIds[$email] = (int) $insUser->fetchColumn();
        }

        $img = [
            'geprek' => 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=640&q=80',
            'ayamBakar' => 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=640&q=80',
            'sunda' => 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=640&q=80',
            'bebek' => 'https://images.unsplash.com/photo-1606728035253-49e8a23146de?auto=format&fit=crop&w=640&q=80',
            'bakso' => 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=640&q=80',
            'mieAyam' => 'https://images.unsplash.com/photo-1552611052-33e04de081de?auto=format&fit=crop&w=640&q=80',
            'ramen' => 'https://images.unsplash.com/photo-1557872943-16a5ac26437e?auto=format&fit=crop&w=640&q=80',
            'riceBowl' => 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=640&q=80',
            'burger' => 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=640&q=80',
            'fries' => 'https://images.unsplash.com/photo-1576107232684-1279f390859f?auto=format&fit=crop&w=640&q=80',
            'kopi' => 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=640&q=80',
            'matcha' => 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=640&q=80',
            'batagor' => 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=640&q=80',
            'tahu' => 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=640&q=80',
            'esTeh' => 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=640&q=80',
            'courier1' => 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
            'courier2' => 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
            'courier3' => 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=200&q=80',
            'courier4' => 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=200&q=80',
        ];

        // 2. 12 Restoran Sekitar Universitas Langlangbuana & Kota Bandung (+ PostGIS GEOGRAPHY)
        $restaurants = [
            ['Ayam Geprek Pangeran Karapitan', 'Nasi & Ayam', 'Jl. Karapitan No. 89, Bandung', 4.8, '09.00 - 21.30', $img['geprek'], -6.9292, 107.6143],
            ['Sate & Ayam Bakar Lengkong', 'Nasi & Ayam', 'Jl. Lengkong Kecil No. 45, Bandung', 4.8, '10.00 - 22.00', $img['ayamBakar'], -6.9259, 107.6148],
            ['Warung Nasi Ibu Imas Balonggede', 'Nasi & Ayam', 'Jl. Balonggede No. 67, Bandung', 4.9, '08.00 - 21.00', $img['sunda'], -6.9265, 107.6064],
            ['Bebek Goreng Dipatiukur', 'Nasi & Ayam', 'Jl. Dipatiukur No. 65, Bandung', 4.7, '11.00 - 22.00', $img['bebek'], -6.8965, 107.6175],
            ['Mie Bakso Akung Lodaya', 'Mie & Bakso', 'Jl. Lodaya No. 123, Bandung', 4.8, '10.00 - 20.00', $img['bakso'], -6.9302, 107.6219],
            ['Bakmi Linggarjati Alun-Alun', 'Mie & Bakso', 'Jl. Balonggede No. 1, Bandung', 4.7, '08.30 - 19.30', $img['mieAyam'], -6.9228, 107.6075],
            ['Ramen Bajuri Burangrang', 'Mie & Bakso', 'Jl. Burangrang No. 28, Bandung', 4.7, '11.00 - 22.00', $img['ramen'], -6.9271, 107.6184],
            ['Rice Bowl & Katsu Cikawao', 'Cepat Saji', 'Jl. Cikawao No. 32, Bandung', 4.6, '10.00 - 21.30', $img['riceBowl'], -6.9264, 107.6158],
            ['Burger Bros Braga', 'Cepat Saji', 'Jl. Braga No. 74, Bandung', 4.7, '10.30 - 22.30', $img['burger'], -6.9175, 107.6094],
            ['Kopi Toko Djawa Braga', 'Kopi & Minuman', 'Jl. Braga No. 81, Bandung', 4.9, '08.00 - 22.00', $img['kopi'], -6.9179, 107.6096],
            ['Kopi Anjis Bengawan', 'Kopi & Minuman', 'Jl. Bengawan No. 34, Bandung', 4.8, '07.30 - 22.30', $img['matcha'], -6.9108, 107.6295],
            ['Batagor Kingsley Veteran', 'Jajanan', 'Jl. Veteran No. 25, Bandung', 4.8, '09.00 - 20.30', $img['batagor'], -6.9196, 107.6147],
        ];
        $restoIds = [];
        $insResto = $pdo->prepare(
            'INSERT INTO restaurants
              (nama, kategori, alamat, rating, jam_buka, foto_url, latitude, longitude, geom)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography)
             RETURNING restaurant_id'
        );
        foreach ($restaurants as $idx => $r) {
            $insResto->execute([$r[0], $r[1], $r[2], $r[3], $r[4], $r[5], $r[6], $r[7], $r[7], $r[6]]);
            $restoIds[$idx + 1] = (int) $insResto->fetchColumn();
        }

        // 3. 32 Menu Makanan Bandung
        $foods = [
            [1, 'Ayam Geprek Sambal Matah', 'Ayam krispi geprek dengan sambal matah segar, nasi hangat, dan lalapan.', 'Nasi & Ayam', 18000, $img['geprek']],
            [1, 'Ayam Geprek Keju Mozzarella', 'Ayam geprek pedas level pilihan dengan lelehan keju mozzarella gurih.', 'Nasi & Ayam', 23000, $img['ayamBakar']],
            [1, 'Nasi Kulit Ayam Crispy Sambal Ijo', 'Kulit ayam goreng super renyah dengan nasi pulen dan sambal cabai hijau.', 'Nasi & Ayam', 17000, $img['riceBowl']],
            [1, 'Es Teh Leci Segar', 'Teh melati seduh segar dengan sirup dan buah leci dingin.', 'Kopi & Minuman', 8000, $img['esTeh']],

            [2, 'Ayam Bakar Madu Lengkong', 'Paha ayam bakar bumbu kecap madu khas Bandung dengan sambal terasi.', 'Nasi & Ayam', 22000, $img['ayamBakar']],
            [2, 'Sate Maranggi Sapi (10 Tusuk)', 'Sate sapi empuk marinasi rempah dengan sambal oncom & tomat segar.', 'Nasi & Ayam', 28000, $img['sunda']],
            [2, 'Paket Nasi Ayam Penyet Komplit', 'Nasi putih, ayam penyet bumbu kuning, tahu tempe, dan es teh manis.', 'Nasi & Ayam', 24000, $img['geprek']],

            [3, 'Nasi Ayam Bakar Sambal Dadak', 'Ayam bakar gurih legendaris khas Sunda disajikan dengan sambal dadak & karedok leunca.', 'Nasi & Ayam', 26000, $img['sunda']],
            [3, 'Nasi Empal Gepuk Sunda', 'Daging sapi gepuk manis gurih empuk dengan taburan bawang goreng dan lalapan.', 'Nasi & Ayam', 28000, $img['ayamBakar']],
            [3, 'Karedok Leunca & Tahu Tempe', 'Karedok leunca pedas segar khas Bandung dilengkapi tahu dan tempe goreng.', 'Nasi & Ayam', 14000, $img['tahu']],

            [4, 'Bebek Goreng Kremes Dipatiukur', 'Bebek goreng empuk tanpa bau amis dengan kremesan renyah dan sambal korek.', 'Nasi & Ayam', 29000, $img['bebek']],
            [4, 'Bebek Bakar Bumbu Hitam', 'Bebek bakar rempah khas dengan bumbu hitam gurih pedas dan lalapan.', 'Nasi & Ayam', 31000, $img['ayamBakar']],

            [5, 'Mie Yamin Manis BPTSK Komplit', 'Mie yamin legendaris Lodaya dengan bakso, pangsit, tahu, siomay, dan ceker.', 'Mie & Bakso', 28000, $img['bakso']],
            [5, 'Bakso Urat Kuah Kaldu Sapi', 'Bakso urat sapi asli kenyal dalam kuah kaldu hangat gurih dan taburan seledri.', 'Mie & Bakso', 22000, $img['bakso']],
            [5, 'Mie Yamin Asin Bakso Pangsit', 'Mie yamin asin gurih dengan topping ayam suwir, bakso halus, dan pangsit kuah.', 'Mie & Bakso', 24000, $img['mieAyam']],

            [6, 'Mie Yamin Manis Bakso Linggarjati', 'Bakmi klasik Bandung sejak 1950 dengan kuah bakso hangat dan acar timun.', 'Mie & Bakso', 25000, $img['mieAyam']],
            [6, 'Pangsit Rebus Kuah Kaldu', 'Pangsit ayam lembut dalam kuah kaldu gurih khas Linggarjati.', 'Mie & Bakso', 19000, $img['batagor']],

            [7, 'Chicken Katsu Shoyu Ramen', 'Kaldu ayam shoyu hangat dengan potongan chicken katsu renyah dan telur ajitama.', 'Mie & Bakso', 26000, $img['ramen']],
            [7, 'Spicy Miso Ramen Burangrang', 'Kuah miso pedas creamy dengan jagung manis, nori, dan ayam panggang.', 'Mie & Bakso', 25000, $img['ramen']],
            [7, 'Beef Curry Udon', 'Mie udon kenyal dengan saus kari Jepang kental dan irisan daging sapi.', 'Mie & Bakso', 28000, $img['mieAyam']],

            [8, 'Rice Bowl Chicken Salted Egg', 'Ayam popcorn krispi berselimut saus telur asin creamy di atas nasi.', 'Cepat Saji', 22000, $img['riceBowl']],
            [8, 'Chicken Katsu Curry Rice', 'Ayam katsu renyah disiram kuah kari Jepang hangat dengan nasi pulen.', 'Cepat Saji', 24000, $img['sunda']],
            [8, 'Rice Bowl Beef Teriyaki', 'Irisan daging sapi saus teriyaki manis gurih dengan telur setengah matang.', 'Cepat Saji', 25000, $img['geprek']],

            [9, 'Classic Smash Beef Burger', 'Patty daging sapi panggang, keju cheddar leleh, selada segar, dan saus spesial.', 'Cepat Saji', 28000, $img['burger']],
            [9, 'Crispy Chicken Burger Braga', 'Fillet ayam krispi dengan coleslaw segar dan roti brioche lembut.', 'Cepat Saji', 24000, $img['burger']],
            [9, 'Cheese French Fries', 'Kentang goreng renyah porsi besar dengan saus keju creamy.', 'Cepat Saji', 16000, $img['fries']],

            [10, 'Es Kopi Awan Signature', 'Es kopi susu ikonik Jl. Braga dengan krim lembut manis gurih di atasnya.', 'Kopi & Minuman', 22000, $img['kopi']],
            [10, 'Es Kopi Toko Djawa Gula Aren', 'Espresso house blend berpadu susu segar dan gula aren khas Priangan.', 'Kopi & Minuman', 20000, $img['kopi']],

            [11, 'Kopi Sanger Dingin Bengawan', 'Kopi sanger autentik racikan barista Bengawan, creamy dan wangi.', 'Kopi & Minuman', 18000, $img['kopi']],
            [11, 'Signature Uji Matcha Latte', 'Bubuk matcha Jepang autentik dengan susu segar dingin.', 'Kopi & Minuman', 21000, $img['matcha']],

            [12, 'Batagor Ikan Tenggiri (Isi 4)', 'Batagor renyah khas Bandung dengan ikan tenggiri asli, bumbu kacang kental, dan jeruk limo.', 'Jajanan', 24000, $img['batagor']],
            [12, 'Siomay Bandung Komplit', 'Siomay kukus hangat, tahu, kentang, dan telur dengan saus kacang gurih.', 'Jajanan', 22000, $img['tahu']],
        ];
        $foodMap = [];
        $insFood = $pdo->prepare(
            'INSERT INTO foods (restaurant_id, nama_makanan, deskripsi, kategori, harga, foto_url, is_available)
             VALUES (?, ?, ?, ?, ?, ?, 1)
             RETURNING food_id'
        );
        foreach ($foods as [$rIdx, $nama, $desc, $kat, $harga, $foto]) {
            $insFood->execute([$restoIds[$rIdx], $nama, $desc, $kat, $harga, $foto]);
            $foodMap[$nama] = ['id' => (int) $insFood->fetchColumn(), 'harga' => $harga];
        }

        // 4. 4 Kurir Plat Bandung (D)
        $couriers = [
            ['Budi Santoso', '0812-3456-7890', 'D 4821 AB', 4.9, $img['courier1']],
            ['Dimas Prakoso', '0813-2244-9911', 'D 2190 CD', 4.8, $img['courier2']],
            ['Agus Setiawan', '0857-8812-3345', 'D 6054 EF', 4.9, $img['courier3']],
            ['Rendra Saputra', '0821-7765-4321', 'D 3318 GH', 4.8, $img['courier4']],
        ];
        $courierIds = [];
        $insCourier = $pdo->prepare(
            'INSERT INTO couriers (nama, nomor_telepon, plat_kendaraan, rating, foto_url)
             VALUES (?, ?, ?, ?, ?)
             RETURNING courier_id'
        );
        foreach ($couriers as $idx => $c) {
            $insCourier->execute($c);
            $courierIds[$idx + 1] = (int) $insCourier->fetchColumn();
        }

        // 5. 2 Pesanan Contoh di Universitas Langlangbuana Bandung
        $demoOrders = [
            [
                'code' => 'NV-1024',
                'restoIdx' => 1,
                'courierIdx' => 1,
                'jarak' => 0.4,
                'ongkir' => 3500,
                'metode' => 'QRIS (Simulasi)',
                'status' => 'Diantar',
                'catatan' => 'Titip di pos satpam gerbang Karapitan',
                'items' => [
                    ['Ayam Geprek Sambal Matah', 1],
                    ['Nasi Kulit Ayam Crispy Sambal Ijo', 1],
                ],
            ],
            [
                'code' => 'NV-1019',
                'restoIdx' => 10,
                'courierIdx' => 2,
                'jarak' => 1.9,
                'ongkir' => 5500,
                'metode' => 'E-Wallet (Simulasi)',
                'status' => 'Selesai',
                'catatan' => 'Es sedikit',
                'items' => [
                    ['Es Kopi Awan Signature', 2],
                ],
            ],
        ];

        $insOrder = $pdo->prepare(
            'INSERT INTO orders
             (order_code, user_id, restaurant_id, courier_id, tanggal, alamat_pengiriman,
              tujuan_lat, tujuan_lng, jarak_km, ongkir, biaya_layanan, total, metode_bayar, status, catatan)
             VALUES (?, ?, ?, ?, NOW(), ?, ?, ?, ?, ?, 1000, ?, ?, ?, ?)
             RETURNING order_id'
        );
        $insDetail = $pdo->prepare(
            'INSERT INTO order_details (order_id, food_id, jumlah, harga) VALUES (?, ?, ?, ?)'
        );
        $insLoc = $pdo->prepare(
            'INSERT INTO delivery_locations (order_id, latitude, longitude, timestamp) VALUES (?, ?, ?, NOW())'
        );

        $mahasiswaId = $userIds['mahasiswa@unla.ac.id'];
        foreach ($demoOrders as $o) {
            $subtotal = 0;
            foreach ($o['items'] as [$fname, $qty]) {
                $subtotal += $foodMap[$fname]['harga'] * $qty;
            }
            $total = $subtotal + $o['ongkir'] + 1000;
            $insOrder->execute([
                $o['code'],
                $mahasiswaId,
                $restoIds[$o['restoIdx']],
                $courierIds[$o['courierIdx']],
                'Universitas Langlangbuana Bandung',
                UNLA_LAT,
                UNLA_LNG,
                $o['jarak'],
                $o['ongkir'],
                $total,
                $o['metode'],
                $o['status'],
                $o['catatan'],
            ]);
            $orderId = (int) $insOrder->fetchColumn();
            foreach ($o['items'] as [$fname, $qty]) {
                $insDetail->execute([$orderId, $foodMap[$fname]['id'], $qty, $foodMap[$fname]['harga']]);
            }
            $rCoords = $restaurants[$o['restoIdx'] - 1];
            $insLoc->execute([
                $orderId,
                ($rCoords[6] + UNLA_LAT) / 2,
                ($rCoords[7] + UNLA_LNG) / 2,
            ]);
        }

        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
}

function getDefaultCategoryPhoto(string $kategori): string
{
    $map = [
        'Nasi & Ayam' => 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=640&q=80',
        'Mie & Bakso' => 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=640&q=80',
        'Cepat Saji' => 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=640&q=80',
        'Kopi & Minuman' => 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=640&q=80',
        'Jajanan' => 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=640&q=80',
    ];
    return $map[$kategori] ?? $map['Nasi & Ayam'];
}
