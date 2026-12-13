<?php
require __DIR__ . '/config.php';

$body = json_decode(file_get_contents('php://input'), true) ?? [];
$action = $body['action'] ?? '';
$email = trim(strtolower($body['email'] ?? ''));
$password = $body['password'] ?? '';
$name = trim($body['name'] ?? '');

if (!$email || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    jsonResponse(['ok' => false, 'error' => 'Email tidak valid'], 400);
}

$pdo = db();

if ($action === 'register') {
    if (strlen($password) < 8) {
        jsonResponse(['ok' => false, 'error' => 'Password minimal 8 karakter'], 400);
    }

    $stmt = $pdo->prepare('SELECT id, password_hash, google_id FROM users WHERE email = ?');
    $stmt->execute([$email]);
    $existing = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($existing) {
        if ($existing['password_hash']) {
            jsonResponse(['ok' => false, 'error' => 'Email sudah terdaftar. Coba login.'], 409);
        }
        // Sudah ada dari Google login sebelumnya -> tambahkan password ke akun yang sama
        $pdo->prepare('UPDATE users SET password_hash = ?, name = COALESCE(NULLIF(?, ""), name) WHERE id = ?')
            ->execute([password_hash($password, PASSWORD_DEFAULT), $name, $existing['id']]);
        $userId = $existing['id'];
    } else {
        $pdo->prepare('INSERT INTO users (email, name, password_hash, email_verified) VALUES (?, ?, ?, 0)')
            ->execute([$email, $name, password_hash($password, PASSWORD_DEFAULT)]);
        $userId = $pdo->lastInsertId();
        // NOTE: di produksi, kirim email verifikasi di sini sebelum email_verified diset 1.
    }

    $_SESSION['user_id'] = $userId;
    $user = $pdo->query('SELECT id, email, name, avatar_url FROM users WHERE id = ' . (int)$userId)->fetch(PDO::FETCH_ASSOC);
    jsonResponse(['ok' => true, 'user' => $user]);
}

if ($action === 'login') {
    $stmt = $pdo->prepare('SELECT id, email, name, avatar_url, password_hash FROM users WHERE email = ?');
    $stmt->execute([$email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user || !$user['password_hash'] || !password_verify($password, $user['password_hash'])) {
        jsonResponse(['ok' => false, 'error' => 'Email atau password salah'], 401);
    }

    unset($user['password_hash']);
    $_SESSION['user_id'] = $user['id'];
    jsonResponse(['ok' => true, 'user' => $user]);
}

jsonResponse(['ok' => false, 'error' => 'Aksi tidak dikenal'], 400);
