<?php
require __DIR__ . '/config.php';

$body = readJsonPost();
$credential = (string)($body['credential'] ?? '');
if ($credential === '') jsonResponse(['ok' => false, 'error' => 'Credential kosong'], 400);

// Verifikasi ID token lewat endpoint resmi Google (cek tanda tangan + kedaluwarsa)
$ctx = stream_context_create(['http' => ['timeout' => 6, 'ignore_errors' => true]]);
$response = @file_get_contents('https://oauth2.googleapis.com/tokeninfo?id_token=' . urlencode($credential), false, $ctx);
$status = 0;
if (isset($http_response_header[0]) && preg_match('#\s(\d{3})\s#', $http_response_header[0], $m)) $status = (int)$m[1];

if ($response === false || $status === 0) {
    jsonResponse(['ok' => false, 'error' => 'Gagal menghubungi Google untuk verifikasi'], 502);
}
if ($status !== 200) {
    jsonResponse(['ok' => false, 'error' => 'Token Google tidak valid'], 401);
}

$payload = json_decode($response, true);
if (!is_array($payload)) jsonResponse(['ok' => false, 'error' => 'Respons Google tidak valid'], 502);

if (($payload['aud'] ?? '') !== GOOGLE_CLIENT_ID) {
    jsonResponse(['ok' => false, 'error' => 'Token tidak valid untuk aplikasi ini'], 401);
}
if (!in_array($payload['iss'] ?? '', ['accounts.google.com', 'https://accounts.google.com'], true)) {
    jsonResponse(['ok' => false, 'error' => 'Penerbit token tidak valid'], 401);
}
if ((int)($payload['exp'] ?? 0) < time()) {
    jsonResponse(['ok' => false, 'error' => 'Token kedaluwarsa'], 401);
}
$emailVerified = ($payload['email_verified'] ?? false);
if ($emailVerified !== true && $emailVerified !== 'true') {
    jsonResponse(['ok' => false, 'error' => 'Email Google belum terverifikasi'], 403);
}
if (empty($payload['sub']) || empty($payload['email'])) {
    jsonResponse(['ok' => false, 'error' => 'Data akun Google tidak lengkap'], 400);
}

$googleId = (string)$payload['sub'];
$email    = strtolower((string)$payload['email']);
$name     = str_cut((string)($payload['name'] ?? ''), 60);
$avatar   = (string)($payload['picture'] ?? '');
if ($avatar !== '' && !preg_match('#^https://#', $avatar)) $avatar = '';

$pdo = db();

$stmt = $pdo->prepare('SELECT id, google_id, email_verified FROM users WHERE google_id = ?');
$stmt->execute([$googleId]);
$user = $stmt->fetch();

if (!$user) {
    $stmt = $pdo->prepare('SELECT id, google_id, email_verified FROM users WHERE email = ?');
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if ($user && !empty($user['google_id']) && $user['google_id'] !== $googleId) {
        jsonResponse(['ok' => false, 'error' => 'Email ini sudah tertaut ke akun Google lain'], 409);
    }
    if ($user && !(int)$user['email_verified']) {
        // Akun dibuat dengan email+password tanpa verifikasi. Pemilik email sebenarnya baru saja
        // membuktikan dirinya lewat Google -> buang password lama (cegah pre-hijacking).
        $pdo->prepare('UPDATE users SET password_hash = NULL WHERE id = ?')->execute([$user['id']]);
    }
}

if ($user) {
    $pdo->prepare('UPDATE users SET google_id = ?, name = COALESCE(NULLIF(name, ""), ?), avatar_url = ?, email_verified = 1 WHERE id = ?')
        ->execute([$googleId, $name, $avatar, $user['id']]);
    $userId = (int)$user['id'];
} else {
    $pdo->prepare('INSERT INTO users (email, name, avatar_url, google_id, email_verified) VALUES (?, ?, ?, ?, 1)')
        ->execute([$email, $name, $avatar, $googleId]);
    $userId = (int)$pdo->lastInsertId();
}

loginUser($userId);
jsonResponse(['ok' => true, 'user' => userPublic($userId)]);
