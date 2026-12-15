<?php
require __DIR__ . '/config.php';

$userId = currentUserId();
jsonResponse(['user' => $userId ? userPublic($userId) : null]);
