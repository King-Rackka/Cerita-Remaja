<?php
/**
 * Router untuk server bawaan PHP:  php -S localhost:8000 router.php
 * Memblokir akses ke folder/berkas internal (database, docs, tools, dll),
 * karena server bawaan PHP tidak membaca .htaccess.
 */
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/';
$path = rawurldecode($path);

if (preg_match('#(^|/)\.[^/]#', $path) && !preg_match('#^/\.well-known/#', $path)
    || preg_match('#^/(database|docs|tools|node_modules)(/|$)#', $path)
    || preg_match('#^/(package(-lock)?\.json|router\.php|README\.md|CHANGELOG\.md)$#i', $path)
    || preg_match('#\.(db|sqlite|sqlite3|log|py)$#i', $path)) {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Forbidden';
    return true;
}
header('Cache-Control: no-cache');
return false;   // sajikan seperti biasa
