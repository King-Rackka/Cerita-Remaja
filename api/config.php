<?php
/**
 * config.php — sesi aman, koneksi SQLite, auto-buat/migrasi tabel, helper umum.
 * File database: database/game.db (atau path lain lewat env VN_DB_PATH).
 * Client ID Google: env GOOGLE_CLIENT_ID (atau ganti default di bawah).
 */
declare(strict_types=1);

// ───────── Sesi ─────────
$isHttps = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
session_set_cookie_params([
    'lifetime' => 0,
    'path'     => '/',
    'secure'   => $isHttps,
    'httponly' => true,
    'samesite' => 'Lax',
]);
session_name('vn_session');
session_start();

define('DB_PATH', getenv('VN_DB_PATH') ?: __DIR__ . '/../database/game.db');
define('GOOGLE_CLIENT_ID', getenv('GOOGLE_CLIENT_ID') ?: '980298847644-0dgqaledk3kbdsnh9bidfppglvq4sns6.apps.googleusercontent.com');
define('MAX_BODY_BYTES', 300 * 1024);

// ───────── Database ─────────
function db(): PDO
{
    static $pdo = null;
    if ($pdo !== null) return $pdo;

    $dir = dirname(DB_PATH);
    if (!is_dir($dir)) @mkdir($dir, 0775, true);

    $pdo = new PDO('sqlite:' . DB_PATH);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $pdo->exec('PRAGMA foreign_keys = ON');

    $pdo->exec("CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        name TEXT,
        avatar_url TEXT,
        password_hash TEXT,
        google_id TEXT UNIQUE,
        email_verified INTEGER DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )");
    $pdo->exec("CREATE TABLE IF NOT EXISTS progress (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        completed_json TEXT,
        last_episode TEXT,
        data_json TEXT,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
    )");
    $pdo->exec("CREATE TABLE IF NOT EXISTS choices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        episode_key TEXT NOT NULL,
        choice_value TEXT NOT NULL,
        chosen_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
    )");
    $pdo->exec("CREATE TABLE IF NOT EXISTS login_attempts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL,
        ip TEXT NOT NULL,
        attempted_at INTEGER NOT NULL
    )");

    // Migrasi dari database lama yang belum menyimpan waktu percobaan login.
    // Indeks di bawah memerlukan kolom attempted_at, jadi tambahkan sebelum membuat indeks.
    $attemptCols = array_column($pdo->query('PRAGMA table_info(login_attempts)')->fetchAll(), 'name');
    if (!in_array('attempted_at', $attemptCols, true)) {
        $pdo->exec('ALTER TABLE login_attempts ADD COLUMN attempted_at INTEGER NOT NULL DEFAULT 0');
    }
    $pdo->exec('CREATE INDEX IF NOT EXISTS idx_attempts_email ON login_attempts(email, attempted_at)');
    $pdo->exec('CREATE INDEX IF NOT EXISTS idx_attempts_ip ON login_attempts(ip, attempted_at)');

    // Migrasi dari versi lama: tambah kolom data_json + 1 baris progress per user
    $cols = array_column($pdo->query('PRAGMA table_info(progress)')->fetchAll(), 'name');
    if (!in_array('data_json', $cols, true)) {
        $pdo->exec('ALTER TABLE progress ADD COLUMN data_json TEXT');
    }
    $pdo->exec('DELETE FROM progress WHERE id NOT IN (SELECT MAX(id) FROM progress GROUP BY user_id)');
    $pdo->exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_progress_user ON progress(user_id)');

    return $pdo;
}

// ───────── Helper HTTP ─────────
function jsonResponse(array $data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

/** Hanya POST + Content-Type JSON (menahan CSRF dari form lintas-situs). Kembalikan body ter-decode. */
function readJsonPost(): array
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        header('Allow: POST');
        jsonResponse(['ok' => false, 'error' => 'Metode tidak diizinkan'], 405);
    }
    $ct = $_SERVER['CONTENT_TYPE'] ?? '';
    if (stripos($ct, 'application/json') !== 0) {
        jsonResponse(['ok' => false, 'error' => 'Content-Type harus application/json'], 415);
    }
    $raw = file_get_contents('php://input', false, null, 0, MAX_BODY_BYTES + 1);
    if ($raw === false || strlen($raw) > MAX_BODY_BYTES) {
        jsonResponse(['ok' => false, 'error' => 'Data terlalu besar'], 413);
    }
    $body = json_decode($raw, true);
    return is_array($body) ? $body : [];
}

function currentUserId(): ?int
{
    return isset($_SESSION['user_id']) ? (int)$_SESSION['user_id'] : null;
}

function loginUser(int $userId): void
{
    session_regenerate_id(true);       // cegah session fixation
    $_SESSION['user_id'] = $userId;
}

function userPublic(int $userId): ?array
{
    $stmt = db()->prepare('SELECT id, email, name, avatar_url, email_verified, created_at,
                                  (password_hash IS NOT NULL AND password_hash != "") AS has_password,
                                  (google_id IS NOT NULL) AS has_google
                           FROM users WHERE id = ?');
    $stmt->execute([$userId]);
    $u = $stmt->fetch();
    if (!$u) return null;
    $u['id'] = (int)$u['id'];
    $u['email_verified'] = (bool)$u['email_verified'];
    $u['has_password'] = (bool)$u['has_password'];
    $u['has_google'] = (bool)$u['has_google'];
    return $u;
}

// ───────── Pembatas percobaan login ─────────
function clientIp(): string
{
    return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
}

function tooManyAttempts(PDO $pdo, string $email): bool
{
    $since = time() - 600;   // 10 menit terakhir
    $pdo->prepare('DELETE FROM login_attempts WHERE attempted_at < ?')->execute([time() - 86400]);
    $q = $pdo->prepare('SELECT COUNT(*) FROM login_attempts WHERE email = ? AND attempted_at > ?');
    $q->execute([$email, $since]);
    if ((int)$q->fetchColumn() >= 5) return true;
    $q = $pdo->prepare('SELECT COUNT(*) FROM login_attempts WHERE ip = ? AND attempted_at > ?');
    $q->execute([clientIp(), $since]);
    return (int)$q->fetchColumn() >= 30;
}

function recordFailedAttempt(PDO $pdo, string $email): void
{
    $pdo->prepare('INSERT INTO login_attempts (email, ip, attempted_at) VALUES (?, ?, ?)')
        ->execute([$email, clientIp(), time()]);
}

function clearAttempts(PDO $pdo, string $email): void
{
    $pdo->prepare('DELETE FROM login_attempts WHERE email = ?')->execute([$email]);
}

/** Potong teks UTF-8 ke $max karakter (tanpa butuh ekstensi mbstring). */
function str_cut(string $s, int $max): string
{
    if (function_exists('mb_substr')) return mb_substr($s, 0, $max);
    if (preg_match_all('/./us', $s, $m)) return implode('', array_slice($m[0], 0, $max));
    return substr($s, 0, $max);
}
