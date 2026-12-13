<?php
require __DIR__ . '/config.php';

$userId = currentUserId();
if (!$userId) {
    jsonResponse(['ok' => false, 'error' => 'Belum login'], 401);
}

$stmt = db()->prepare('SELECT completed_json, last_episode, updated_at FROM progress WHERE user_id = ?');
$stmt->execute([$userId]);
$row = $stmt->fetch(PDO::FETCH_ASSOC);

jsonResponse(['ok' => true, 'progress' => $row ?: null]);
