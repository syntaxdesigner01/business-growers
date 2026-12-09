<?php
declare(strict_types=1);

/**
 * Applies the SQL files in database/migrations/ that this database has not seen yet.
 *
 *   docker compose exec app php database/migrate.php          # apply
 *   docker compose exec app php database/migrate.php --status # list, change nothing
 *
 * `database/schema.sql` is the fresh-install path and already records every migration
 * as applied, so a brand-new database comes out of `docker compose up` with nothing to
 * do here. Migrations exist for installations that already hold data.
 *
 * MySQL does not roll DDL back, so a failure stops at the statement that broke and
 * says which one it was. Take a mysqldump before running this on anything real.
 */

require __DIR__ . '/../app/bootstrap.php';

use App\Support\Database;

$statusOnly = in_array('--status', $argv, true);
$pdo = Database::connection();

$pdo->exec(
    'CREATE TABLE IF NOT EXISTS schema_migrations (
        version    VARCHAR(80) PRIMARY KEY,
        applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
     ) ENGINE=InnoDB'
);

$applied = $pdo->query('SELECT version FROM schema_migrations')->fetchAll(PDO::FETCH_COLUMN);

// Baseline. An installation built from the old schema.sql has every 0001 table but no
// migration history, and re-running 0001 there would only collide. If the database
// already has the baseline's tables, stamp 0001 as applied instead of executing it.
if ($applied === [] && $pdo->query("SHOW TABLES LIKE 'customers'")->fetch() !== false) {
    if (!$statusOnly) {
        $pdo->exec("INSERT INTO schema_migrations (version) VALUES ('0001_baseline')");
        echo "Existing database recognised — 0001_baseline marked as already applied.\n\n";
    }
    $applied[] = '0001_baseline';
}
$files   = glob(__DIR__ . '/migrations/*.sql') ?: [];
sort($files);

$pending = [];
foreach ($files as $file) {
    $version = basename($file, '.sql');
    $done    = in_array($version, $applied, true);
    echo sprintf("  %s  %s\n", $done ? '✓' : '·', $version);
    if (!$done) {
        $pending[$version] = $file;
    }
}

if ($statusOnly) {
    echo count($pending) === 0 ? "\nUp to date.\n" : "\n" . count($pending) . " pending.\n";
    exit(0);
}

if ($pending === []) {
    echo "\nUp to date.\n";
    exit(0);
}

foreach ($pending as $version => $file) {
    echo "\nApplying {$version} …\n";
    $statements = splitSql(file_get_contents($file));
    foreach ($statements as $i => $sql) {
        try {
            $pdo->exec($sql);
        } catch (Throwable $e) {
            fwrite(STDERR, "\nFAILED on statement " . ($i + 1) . " of {$version}:\n\n"
                . substr($sql, 0, 500) . "\n\n" . $e->getMessage() . "\n\n"
                . "The database is half-migrated. Restore your dump before retrying.\n");
            exit(1);
        }
    }
    $pdo->prepare('INSERT INTO schema_migrations (version) VALUES (?)')->execute([$version]);
    echo "  " . count($statements) . " statements applied.\n";
}

echo "\nDone.\n";

/**
 * Splits a migration file into statements. Quote-aware, because at least one blurb
 * contains a semicolon; also drops `--` line comments so they can't hide one.
 *
 * @return list<string>
 */
function splitSql(string $sql): array
{
    $out = [];
    $buf = '';
    $len = strlen($sql);
    $quote = null;          // the quote character we are inside, or null
    $lineComment = false;

    for ($i = 0; $i < $len; $i++) {
        $ch   = $sql[$i];
        $next = $i + 1 < $len ? $sql[$i + 1] : '';

        if ($lineComment) {
            if ($ch === "\n") {
                $lineComment = false;
                $buf .= $ch;
            }
            continue;
        }

        if ($quote === null && $ch === '-' && $next === '-') {
            $lineComment = true;
            continue;
        }

        if ($quote !== null) {
            $buf .= $ch;
            if ($ch === '\\' && $next !== '') {   // escaped character inside a string
                $buf .= $next;
                $i++;
            } elseif ($ch === $quote) {
                $quote = ($next === $quote) ? $quote : null;
                if ($next === $quote) {           // doubled quote, still inside
                    $buf .= $next;
                    $i++;
                }
            }
            continue;
        }

        if ($ch === "'" || $ch === '"' || $ch === '`') {
            $quote = $ch;
            $buf  .= $ch;
            continue;
        }

        if ($ch === ';') {
            $trimmed = trim($buf);
            if ($trimmed !== '') {
                $out[] = $trimmed;
            }
            $buf = '';
            continue;
        }

        $buf .= $ch;
    }

    $trimmed = trim($buf);
    if ($trimmed !== '') {
        $out[] = $trimmed;
    }

    return $out;
}
