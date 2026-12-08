<?php
declare(strict_types=1);

/**
 * Creating tables and loading starter content, shared by database/setup.php and the API.
 * The API calls ensure_schema() so a content type added in a later release (e.g. the blog)
 * gets its table on the live server without anyone running setup.php by hand.
 */

function run_schema(): void
{
    $sql = file_get_contents(BACKEND_ROOT . '/database/schema.sql');
    foreach (array_filter(array_map('trim', explode(';', $sql))) as $statement) {
        if (preg_match('/^\s*(--.*\n\s*)*$/', $statement)) {
            continue;
        }
        db()->exec($statement);
    }
}

function read_seed(): array
{
    static $seed = null;
    if ($seed === null) {
        $file = BACKEND_ROOT . '/database/seed.json';
        $seed = is_readable($file) ? (json_decode((string) file_get_contents($file), true) ?: []) : [];
    }
    return $seed;
}

/** Loads the starter rows for one collection if its table is empty. Returns the number of rows added. */
function seed_collection(string $name): int
{
    $def = COLLECTIONS[$name];
    $items = read_seed()[$name] ?? [];
    if (!$items || (int) db()->query("SELECT COUNT(*) FROM `$name`")->fetchColumn() > 0) {
        return 0;
    }
    foreach ($items as $i => $item) {
        $row = api_to_row($def, $item, true);
        $row['sort_order'] = $i + 1;
        $cols = array_keys($row);
        db()->prepare("INSERT INTO `$name` (`" . implode('`, `', $cols) . '`) VALUES (' . implode(', ', array_fill(0, count($cols), '?')) . ')')
            ->execute(array_values($row));
    }
    return count($items);
}

/** Content types added after the first release: filled with starter content on servers that are upgraded. */
const SEED_ON_UPGRADE = ['posts'];

/** Tables with no starter content that later releases added (created on the next request). */
const EXTRA_TABLES = ['bookings'];

/**
 * Creates any missing content table and fills it with its starter content.
 * A new table stays "pending" until its starter content has actually been loaded: during an
 * FTP deploy the code can arrive before seed.json does, and the next request then retries.
 */
function ensure_schema(): void
{
    $have = db()->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
    $missing = array_values(array_diff(array_keys(COLLECTIONS), $have));
    if ($missing || array_diff(EXTRA_TABLES, $have)) {
        run_schema();
    }

    $stored = in_array('settings', $have, true) ? read_setting('_schema') : null;
    $state = is_array($stored) ? $stored : ['pending' => []];
    if (!is_array($stored)) {
        // First run of this code: queue upgrade-only types that exist but are still empty.
        foreach (SEED_ON_UPGRADE as $name) {
            if (in_array($name, $have, true) && (int) db()->query("SELECT COUNT(*) FROM `$name`")->fetchColumn() === 0) {
                $state['pending'][] = $name;
            }
        }
    }
    $pending = array_values(array_unique(array_merge($state['pending'] ?? [], $missing)));
    $save = function (array $list) {
        db()->prepare('INSERT INTO settings (`key`, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)')
            ->execute(['_schema', json_encode(['pending' => $list])]);
    };
    // Remember new tables before seeding, so a failed seed is retried on the next request.
    if (!is_array($stored) || $pending !== ($state['pending'] ?? [])) {
        $save($pending);
    }

    $left = [];
    foreach ($pending as $name) {
        if (!isset(COLLECTIONS[$name])) {
            continue;
        }
        $empty = (int) db()->query("SELECT COUNT(*) FROM `$name`")->fetchColumn() === 0;
        if ($empty && seed_collection($name) === 0) {
            $left[] = $name; // starter content not available yet: try again next time
        }
    }

    if ($left !== $pending) {
        $save($left);
    }
}
