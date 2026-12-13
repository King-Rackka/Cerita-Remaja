<?php
require __DIR__ . '/config.php';


define('GOOGLE_CLIENT_ID', '980298847644-0dgqaledk3kbdsnh9bidfppglvq4sns6.apps.googleusercontent.com');

$body = json_decode(file_get_contents('php://input'), true) ?? [];
$credential = $body['credential'] ?? '';

if (!$credential) {
    jsonResponse(['ok' => false, 'error' => 'Credential kosong'], 400);
}

$verifyUrl = 'https://oauth2.googleapis.com/tokeninfo?id_token=' . urlencode($credential);
$response = @file_get_contents($verifyUrl);

if (!$response) {
    jsonResponse(['ok' => false, 'error' => 'Gagal verifikasi token ke Google'], 502);
}

$payload = json_decode($response, true);

if (!isset($payload['aud']) || $payload['aud'] !== GOOGLE_CLIENT_ID) {
    jsonResponse(['ok' => false, 'error' => 'Token tidak valid untuk aplikasi ini'], 401);
}

$googleId = $payload['sub'];
$email = strtolower($payload['email']);
$emailVerified = $payload['email_verified'] === 'true' || $payload['email_verified'] === true;
$name = $payload['name'] ?? '';
$avatar = $payload['picture'] ?? '';

$pdo = db();

$stmt = $pdo->prepare('SELECT id, google_id FROM users WHERE email = ? OR google_id = ?');
$stmt->execute([$email, $googleId]);
$existing = $stmt->fetch(PDO::FETCH_ASSOC);

if ($existing) {
    // Akun sudah ada (baik daftar manual maupun Google sebelumnya) -> auto-link / update
    $pdo->prepare('UPDATE users SET google_id = ?, name = COALESCE(NULLIF(?, ""), name), avatar_url = ?, email_verified = 1 WHERE id = ?')
        ->execute([$googleId, $name, $avatar, $existing['id']]);
    $userId = $existing['id'];
} else {
    $pdo->prepare('INSERT INTO users (email, name, avatar_url, google_id, email_verified) VALUES (?, ?, ?, ?, ?)')
        ->execute([$email, $name, $avatar, $googleId, $emailVerified ? 1 : 0]);
    $userId = $pdo->lastInsertId();
}

$_SESSION['user_id'] = $userId;
$user = $pdo->query('SELECT id, email, name, avatar_url FROM users WHERE id = ' . (int)$userId)->fetch(PDO::FETCH_ASSOC);

jsonResponse(['ok' => true, 'user' => $user]);
