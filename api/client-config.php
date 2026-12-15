<?php
// Konfigurasi publik untuk frontend (Client ID Google bersifat publik, bukan rahasia).
require __DIR__ . '/config.php';

jsonResponse(['googleClientId' => GOOGLE_CLIENT_ID ?: null]);
