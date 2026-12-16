<?php
// Shared limits mirror src/js/story.js. Keep legacy saves readable.
function cleanStoryState($value): array {
    if (!is_array($value)) $value = [];
    $decisions = [];
    $seen = [];
    $validId = fn($id) => is_string($id) && preg_match('/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/D', $id)
        && !in_array($id, ['__proto__', 'prototype', 'constructor'], true);
    foreach (array_slice((array)($value['decisions'] ?? []), 0, 500) as $item) {
        if (!is_array($item) || !$validId($item['id'] ?? null) || !$validId($item['option'] ?? null)
            || isset($seen[$item['id']])) continue;
        $seen[$item['id']] = true;
        $relationships = [];
        foreach (array_slice((array)($item['relationships'] ?? []), 0, 32, true) as $key => $delta) {
            if ($validId($key) && is_int($delta) && abs($delta) <= 100) $relationships[$key] = $delta;
        }
        $decisions[] = ['id' => $item['id'], 'option' => $item['option'], 'relationships' => (object)$relationships];
    }
    return ['decisions' => $decisions];
}
