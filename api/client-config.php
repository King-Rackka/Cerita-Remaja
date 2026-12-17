<?php
// Konfigurasi publik untuk frontend (Client ID Google bersifat publik, bukan rahasia).
require __DIR__ . '/config.php';

header('Cache-Control: no-store');
jsonResponse([
    'googleClientId' => GOOGLE_CLIENT_ID ?: null,
    'development' => getenv('VN_MODE') === 'development',
]);
