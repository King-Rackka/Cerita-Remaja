<?php
require __DIR__ . '/config.php';
require_once __DIR__ . '/story-state.php';

$userId = currentUserId();
if (!$userId) jsonResponse(['ok' => false, 'error' => 'Belum login'], 401);

$body = readJsonPost();
$in = $body['data'] ?? null;
if (!is_array($in)) jsonResponse(['ok' => false, 'error' => 'Data tidak valid'], 400);

/** Bersihkan & batasi data dari klien: hanya kunci yang dikenal, tipe & ukuran dibatasi. */
function cleanString($v, int $max): ?string { return is_string($v) ? str_cut($v, $max) : null; }

$completed = [];
foreach ((array)($in['completed'] ?? []) as $k) {
    if (is_string($k) && preg_match('/^[A-Za-z0-9_-]{1,40}$/', $k)) $completed[] = $k;
}
$completed = array_values(array_unique(array_slice($completed, 0, 500)));

$flags = [];
foreach ((array)($in['flags'] ?? []) as $k => $v) {
    if (is_string($k) && preg_match('/^[A-Za-z0-9_.-]{1,40}$/', $k) && (is_scalar($v) || $v === null)) {
        $flags[$k] = is_string($v) ? str_cut($v, 100) : $v;
    }
    if (count($flags) >= 200) break;
}

$read = [];
foreach ((array)($in['read'] ?? []) as $ep => $lines) {
    if (!is_string($ep) || !preg_match('/^[A-Za-z0-9_-]{1,40}$/', $ep) || !is_array($lines)) continue;
    $clean = [];
    foreach ($lines as $l) {
        if (is_string($l) && preg_match('/^[A-Za-z0-9_-]{1,60}:\d{1,5}$/', $l)) $clean[] = $l;
        if (count($clean) >= 2000) break;
    }
    $read[$ep] = $clean;
    if (count($read) >= 200) break;
}

$saves = [];
foreach (['auto', 's1', 's2', 's3'] as $slot) {
    $s = $in['saves'][$slot] ?? null;
    if (!is_array($s)) continue;
    $backlog = [];
    foreach (array_slice((array)($s['backlog'] ?? []), -30) as $b) {
        if (!is_array($b)) continue;
        $backlog[] = ['speaker' => cleanString($b['speaker'] ?? '', 60) ?? '', 'text' => cleanString($b['text'] ?? '', 300) ?? '',
                      'action' => !empty($b['action']), 'choice' => !empty($b['choice']), 'key' => cleanString($b['key'] ?? '', 30) ?? ''];
    }
    $saves[$slot] = [
        'chapter' => cleanString((string)($s['chapter'] ?? ''), 20),
        'episode' => cleanString((string)($s['episode'] ?? ''), 20),
        'episodeTitle' => cleanString($s['episodeTitle'] ?? '', 60),
        'scene' => isset($s['scene']) ? cleanString((string)$s['scene'], 60) : null,
        'index' => max(0, (int)($s['index'] ?? 0)),
        'flags' => (object)array_filter((array)($s['flags'] ?? []), fn($v, $k) => is_string($k) && (is_scalar($v) || $v === null), ARRAY_FILTER_USE_BOTH),
        'story' => cleanStoryState($s['story'] ?? []),
        'backlog' => $backlog,
        'bg' => cleanString($s['bg'] ?? '', 200),
        'bgm' => cleanString($s['bgm'] ?? '', 40),
        'preview' => cleanString($s['preview'] ?? '', 140),
        'speaker' => cleanString($s['speaker'] ?? '', 60),
        'savedAt' => cleanString($s['savedAt'] ?? '', 40),
    ];
}

$last = cleanString($in['lastEpisode'] ?? null, 40);
$clean = [
    'v' => 2, 'completed' => $completed, 'flags' => (object)$flags, 'story' => cleanStoryState($in['story'] ?? []), 'read' => (object)$read, 'saves' => (object)$saves,
    'lastEpisode' => $last, 'updatedAt' => cleanString($in['updatedAt'] ?? null, 40),
];
$json = json_encode($clean, JSON_UNESCAPED_UNICODE);
if ($json === false || strlen($json) > 250 * 1024) jsonResponse(['ok' => false, 'error' => 'Data progress terlalu besar'], 413);

db()->prepare('INSERT INTO progress (user_id, completed_json, last_episode, data_json, updated_at)
               VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
               ON CONFLICT(user_id) DO UPDATE SET completed_json = excluded.completed_json,
                   last_episode = excluded.last_episode, data_json = excluded.data_json, updated_at = CURRENT_TIMESTAMP')
    ->execute([$userId, json_encode($completed), $last, $json]);

jsonResponse(['ok' => true]);
