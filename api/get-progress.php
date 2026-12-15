<?php
require __DIR__ . '/config.php';

$userId = currentUserId();
if (!$userId) jsonResponse(['ok' => false, 'error' => 'Belum login'], 401);

$stmt = db()->prepare('SELECT completed_json, last_episode, data_json, updated_at FROM progress WHERE user_id = ?');
$stmt->execute([$userId]);
$row = $stmt->fetch();

if (!$row) jsonResponse(['ok' => true, 'data' => null, 'updatedAt' => null]);

$data = $row['data_json'] ? json_decode($row['data_json'], true) : null;
if (!is_array($data)) {
    // data versi lama (sebelum data_json ada)
    $completed = json_decode((string)$row['completed_json'], true);
    $data = ['v' => 2, 'completed' => is_array($completed) ? $completed : [], 'flags' => new stdClass(),
             'read' => new stdClass(), 'saves' => new stdClass(), 'lastEpisode' => $row['last_episode'], 'updatedAt' => null];
}
foreach (['flags', 'read', 'saves'] as $k) {      // pastikan objek, bukan array kosong
    if (empty($data[$k])) $data[$k] = new stdClass();
}
jsonResponse(['ok' => true, 'data' => $data, 'updatedAt' => $row['updated_at']]);
