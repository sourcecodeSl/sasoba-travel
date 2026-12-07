<?php
/**
 * Creates all tables and, for any empty content table, loads the starter content
 * from seed.json (exported from the website's original data).
 *
 *   C:\xampp\php\php.exe backend\database\setup.php
 *
 * Safe to run again: existing tables and data are left untouched.
 */
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('Run this script from the command line.');
}

require __DIR__ . '/../src/bootstrap.php';
require __DIR__ . '/../src/content.php';
require __DIR__ . '/../src/schema.php';

run_schema();
echo "✓ Tables ready\n";

$seed = read_seed();

foreach (array_keys(COLLECTIONS) as $name) {
    $added = seed_collection($name);
    if ($added) {
        echo "✓ $name: loaded $added rows\n";
    } else {
        $count = (int) db()->query("SELECT COUNT(*) FROM `$name`")->fetchColumn();
        echo "• $name: kept existing ($count rows)\n";
    }
}

foreach (SETTINGS as $key) {
    $exists = db()->prepare('SELECT COUNT(*) FROM settings WHERE `key` = ?');
    $exists->execute([$key]);
    if ((int) $exists->fetchColumn() === 0 && isset($seed[$key])) {
        db()->prepare('INSERT INTO settings (`key`, value) VALUES (?, ?)')
            ->execute([$key, json_encode($seed[$key], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)]);
        echo "✓ setting \"$key\" loaded\n";
    }
}

echo "\nDone. Open the admin panel at /admin to create your administrator account.\n";
