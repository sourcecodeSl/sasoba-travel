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
        $seed = json_decode((string) file_get_contents(BACKEND_ROOT . '/database/seed.json'), true) ?: [];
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

/** Creates any missing content table and fills just that table with its starter content. */
function ensure_schema(): void
{
    $have = db()->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
    $missing = array_diff(array_keys(COLLECTIONS), $have);
    if (!$missing) {
        return;
    }
    run_schema();
    foreach ($missing as $name) {
        seed_collection($name);
    }
}
