<?php
declare(strict_types=1);

/**
 * /sitemap.xml (rewritten here by the web root .htaccess).
 * Lists the main pages, the international landing pages (with hreflang alternates)
 * and every published destination, journey and blog post from the database.
 */

require __DIR__ . '/src/bootstrap.php';
require __DIR__ . '/src/content.php';
require __DIR__ . '/src/schema.php';

// Keep in step with frontend/src/data/markets.js
const MARKETS = [
    'en' => 'en-GB',
    'de' => 'de-DE',
    'fr' => 'fr-FR',
    'nl' => 'nl-NL',
    'de-ch' => 'de-CH',
    'es' => 'es-ES',
    'it' => 'it-IT',
];

$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
$host = preg_replace('/[^a-z0-9.\-:]/i', '', (string) ($_SERVER['HTTP_HOST'] ?? 'sasobatravels.com'));
$base = ($https ? 'https' : 'http') . '://' . $host;

$urls = [];
$add = function (string $path, ?string $lastmod = null, string $freq = 'monthly', string $priority = '0.6', array $alternates = []) use (&$urls, $base) {
    $urls[] = ['loc' => $base . $path, 'lastmod' => $lastmod, 'freq' => $freq, 'priority' => $priority, 'alternates' => $alternates];
};

// Home + landing pages share one hreflang cluster.
$cluster = ['x-default' => $base . '/'];
foreach (MARKETS as $code => $hreflang) {
    $cluster[$hreflang] = $base . "/$code/";
}
$add('/', null, 'weekly', '1.0', $cluster);
foreach (array_keys(MARKETS) as $code) {
    $add("/$code/", null, 'monthly', '0.9', $cluster);
}

foreach (['/destinations' => '0.8', '/journeys' => '0.8', '/safari' => '0.7', '/cultural' => '0.7', '/stays' => '0.7', '/blog' => '0.7', '/about' => '0.5'] as $path => $priority) {
    $add($path, null, 'weekly', $priority);
}

try {
    ensure_schema();
    $sections = ['destinations' => '/destinations/', 'journeys' => '/journeys/', 'posts' => '/blog/'];
    foreach ($sections as $table => $prefix) {
        foreach (db()->query("SELECT slug, updated_at FROM `$table` WHERE is_published = 1 ORDER BY sort_order, id") as $r) {
            $add($prefix . rawurlencode($r['slug']), substr((string) $r['updated_at'], 0, 10), 'monthly', $table === 'posts' ? '0.6' : '0.7');
        }
    }
} catch (Throwable $e) {
    // Database unreachable: still serve the static pages.
    error_log('[sasoba-sitemap] ' . $e->getMessage());
}

header('Content-Type: application/xml; charset=utf-8');
header('Cache-Control: public, max-age=3600');

$esc = fn ($s) => htmlspecialchars($s, ENT_XML1 | ENT_QUOTES, 'UTF-8');
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">' . "\n";
foreach ($urls as $u) {
    echo "  <url>\n    <loc>" . $esc($u['loc']) . "</loc>\n";
    foreach ($u['alternates'] as $lang => $href) {
        echo '    <xhtml:link rel="alternate" hreflang="' . $esc($lang) . '" href="' . $esc($href) . "\"/>\n";
    }
    if ($u['lastmod']) {
        echo '    <lastmod>' . $esc($u['lastmod']) . "</lastmod>\n";
    }
    echo "    <changefreq>{$u['freq']}</changefreq>\n    <priority>{$u['priority']}</priority>\n  </url>\n";
}
echo "</urlset>\n";
