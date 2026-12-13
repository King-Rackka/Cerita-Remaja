<?php
require __DIR__ . '/config.php';

$userId = currentUserId();
if (!$userId) {
    jsonResponse(['ok' => false, 'error' => 'Belum login'], 401);
}

$body = json_decode(file_get_contents('php://input'), true) ?? [];
$completed = json_encode($body['completed'] ?? []);
$lastEpisode = $body['lastEpisode'] ?? null;

$pdo = db();
$stmt = $pdo->prepare('SELECT id FROM progress WHERE user_id = ?');
$stmt->execute([$userId]);
$row = $stmt->fetch(PDO::FETCH_ASSOC);

if ($row) {
    $pdo->prepare('UPDATE progress SET completed_json = ?, last_episode = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?')
        ->execute([$completed, $lastEpisode, $userId]);
} else {
    $pdo->prepare('INSERT INTO progress (user_id, completed_json, last_episode) VALUES (?, ?, ?)')
        ->execute([$userId, $completed, $lastEpisode]);
}

jsonResponse(['ok' => true]);
