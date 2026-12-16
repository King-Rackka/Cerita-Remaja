<?php
require __DIR__ . '/config.php';

$body = readJsonPost();
$action   = $body['action'] ?? '';
$email    = trim(strtolower((string)($body['email'] ?? '')));
$password = (string)($body['password'] ?? '');
$name     = trim((string)($body['name'] ?? ''));

if ($email === '' || strlen($email) > 254 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    jsonResponse(['ok' => false, 'error' => 'Email tidak valid'], 400);
}

$pdo = db();

if ($action === 'register') {
    if (strlen($password) < 8) jsonResponse(['ok' => false, 'error' => 'Password minimal 8 karakter'], 400);
    if (strlen($password) > 72) jsonResponse(['ok' => false, 'error' => 'Password maksimal 72 karakter'], 400);
    $name = str_cut($name, 60);

    $stmt = $pdo->prepare('SELECT id, password_hash FROM users WHERE email = ?');
    $stmt->execute([$email]);
    $existing = $stmt->fetch();

    if ($existing) {
        // JANGAN pernah menambahkan password ke akun yang sudah ada tanpa bukti kepemilikan email
        // (celah pengambilalihan akun). Akun Google harus masuk lewat Google.
        if (!empty($existing['password_hash'])) {
            jsonResponse(['ok' => false, 'error' => 'Email sudah terdaftar. Coba masuk.'], 409);
        }
        jsonResponse(['ok' => false, 'error' => 'Email ini terdaftar lewat Google. Masuk dengan tombol Google.'], 409);
    }

    $pdo->prepare('INSERT INTO users (email, name, password_hash, email_verified) VALUES (?, ?, ?, 0)')
        ->execute([$email, $name, password_hash($password, PASSWORD_DEFAULT)]);
    $userId = (int)$pdo->lastInsertId();
    // TODO produksi: kirim email verifikasi sebelum email_verified diset 1.

    loginUser($userId);
    jsonResponse(['ok' => true, 'user' => userPublic($userId)]);
}

if ($action === 'login') {
    if (tooManyAttempts($pdo, $email)) {
        jsonResponse(['ok' => false, 'error' => 'Terlalu banyak percobaan. Coba lagi dalam 10 menit.'], 429);
    }

    $stmt = $pdo->prepare('SELECT id, password_hash FROM users WHERE email = ?');
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    // verifikasi tetap dijalankan walau user tak ada, supaya waktu respons seragam
    $hash = ($user && !empty($user['password_hash'])) ? $user['password_hash'] : '$2y$10$usesomesillystringforsalt.invalidhashvalueXXXXXXXXXXXXXXXXXX';
    $valid = password_verify($password, $hash) && $user && !empty($user['password_hash']);

    if (!$valid) {
        recordFailedAttempt($pdo, $email);
        jsonResponse(['ok' => false, 'error' => 'Email atau password salah. Jika akun dibuat dengan Google, pilih tombol Google.'], 401);
    }

    if (password_needs_rehash($user['password_hash'], PASSWORD_DEFAULT)) {
        $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?')
            ->execute([password_hash($password, PASSWORD_DEFAULT), $user['id']]);
    }
    clearAttempts($pdo, $email);
    loginUser((int)$user['id']);
    jsonResponse(['ok' => true, 'user' => userPublic((int)$user['id'])]);
}

jsonResponse(['ok' => false, 'error' => 'Aksi tidak dikenal'], 400);
