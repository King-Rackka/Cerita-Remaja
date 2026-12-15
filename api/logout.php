<?php
require __DIR__ . '/config.php';

readJsonPost();   // wajib POST + JSON (cegah logout paksa lewat link/gambar)
$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $p = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
}
session_destroy();
jsonResponse(['ok' => true]);
