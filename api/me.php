<?php
require __DIR__ . '/config.php';

$userId = currentUserId();
if (!$userId) {
    jsonResponse(['user' => null], 401);
}

$user = db()->query('SELECT id, email, name, avatar_url FROM users WHERE id = ' . (int)$userId)->fetch(PDO::FETCH_ASSOC);
jsonResponse(['user' => $user]);
