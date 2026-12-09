<?php
declare(strict_types=1);

namespace App\Support;

use App\Http\HttpException;
use PDO;
use PDOException;
use Throwable;

/** Lazy PDO connection plus the small query helpers the rest of the app uses. */
final class Database
{
    private static ?PDO $pdo = null;

    /** @var list<callable> Work deferred until the outermost transaction commits. */
    private static array $afterCommit = [];

    public static function connection(): PDO
    {
        if (self::$pdo === null) {
            $host = getenv('DB_HOST') ?: '127.0.0.1';
            $port = getenv('DB_PORT') ?: '3306';
            $name = getenv('DB_DATABASE') ?: 'zion_delight';
            self::$pdo = new PDO(
                "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4",
                getenv('DB_USERNAME') ?: 'zion',
                getenv('DB_PASSWORD') ?: 'secret',
                [
                    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    PDO::ATTR_EMULATE_PREPARES   => false,
                    PDO::ATTR_TIMEOUT            => 3,
                ]
            );
            self::$pdo->exec("SET time_zone = '+01:00'");
        }
        return self::$pdo;
    }

    /** @return list<array<string,mixed>> */
    public static function select(string $sql, array $params = []): array
    {
        return self::run($sql, $params)->fetchAll();
    }

    /** @return array<string,mixed>|null */
    public static function first(string $sql, array $params = []): ?array
    {
        $row = self::run($sql, $params)->fetch();
        return $row === false ? null : $row;
    }

    public static function value(string $sql, array $params = []): mixed
    {
        $v = self::run($sql, $params)->fetchColumn();
        return $v === false ? null : $v;
    }

    public static function execute(string $sql, array $params = []): int
    {
        return self::run($sql, $params)->rowCount();
    }

    public static function insert(string $table, array $data): int
    {
        $cols = array_keys($data);
        $sql  = sprintf(
            'INSERT INTO `%s` (%s) VALUES (%s)',
            $table,
            implode(', ', array_map(static fn ($c) => "`{$c}`", $cols)),
            implode(', ', array_map(static fn ($c) => ':' . $c, $cols))
        );
        self::run($sql, $data);
        return (int) self::connection()->lastInsertId();
    }

    public static function update(string $table, array $data, string $where, array $whereParams = []): int
    {
        $sets = implode(', ', array_map(static fn ($c) => "`{$c}` = :set_{$c}", array_keys($data)));
        $params = $whereParams;
        foreach ($data as $col => $val) {
            $params['set_' . $col] = $val;
        }
        return self::execute("UPDATE `{$table}` SET {$sets} WHERE {$where}", $params);
    }

    public static function transaction(callable $fn): mixed
    {
        $pdo = self::connection();
        if ($pdo->inTransaction()) {
            return $fn();   // the outermost call owns the commit and the after-commit work
        }
        $pdo->beginTransaction();
        try {
            $result = $fn();
            $pdo->commit();
        } catch (Throwable $e) {
            $pdo->rollBack();
            self::$afterCommit = [];   // the rows are gone; the follow-up work must not run
            throw $e;
        }
        self::runAfterCommit();
        return $result;
    }

    /**
     * Run $fn once the outermost transaction has committed — immediately if there is none.
     *
     * For work that must not happen until the rows are durable and must never run while
     * the transaction holds its locks: sending an email, calling an external service. An
     * SMTP connect to an unreachable host blocks for the socket timeout, and doing that
     * inside the transaction held row locks for the whole of it.
     */
    public static function afterCommit(callable $fn): void
    {
        if (!self::connection()->inTransaction()) {
            $fn();
            return;
        }
        self::$afterCommit[] = $fn;
    }

    private static function runAfterCommit(): void
    {
        $queued = self::$afterCommit;
        self::$afterCommit = [];
        foreach ($queued as $fn) {
            // The write already succeeded, so a failure here must not undo it or surface
            // as an error to the caller — it goes to the log, like any other send failure.
            try {
                $fn();
            } catch (Throwable $e) {
                error_log('[zion-db] after-commit task failed: ' . $e->getMessage());
            }
        }
    }

    /** @return array{ok:bool,error?:string,tables?:int} */
    public static function status(): array
    {
        if (!extension_loaded('pdo_mysql')) {
            return ['ok' => false, 'error' => 'pdo_mysql extension not installed'];
        }
        try {
            $n = (int) self::value('SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE()');
            return ['ok' => true, 'tables' => $n];
        } catch (Throwable $e) {
            return ['ok' => false, 'error' => $e->getMessage()];
        }
    }

    private static function run(string $sql, array $params): \PDOStatement
    {
        $stmt = self::connection()->prepare($sql);
        foreach ($params as $key => $value) {
            $name = is_int($key) ? $key + 1 : ':' . ltrim((string) $key, ':');
            $stmt->bindValue(
                $name,
                $value,
                match (true) {
                    is_int($value)  => PDO::PARAM_INT,
                    is_bool($value) => PDO::PARAM_INT,
                    $value === null => PDO::PARAM_NULL,
                    default         => PDO::PARAM_STR,
                }
            );
        }
        try {
            $stmt->execute();
        } catch (PDOException $e) {
            throw self::translate($e);
        }

        return $stmt;
    }

    /**
     * A database integrity error is a bad request, not a server fault: the caller
     * named a market or a collector that is not there, or repeated something that
     * has to be unique. Without this the raw SQLSTATE text — table, column and
     * constraint names — travels to the browser, because the router hands any
     * non-HttpException message straight to the response.
     *
     * The original is logged. Anything that is not an integrity error is left
     * alone so it still surfaces as a 500.
     */
    private static function translate(PDOException $e): Throwable
    {
        error_log('[zion-db] ' . $e->getMessage());

        if (($e->errorInfo[0] ?? '') !== '23000') {
            return $e;
        }

        return match ((int) ($e->errorInfo[1] ?? 0)) {
            1452, 1216, 1217, 1451 => HttpException::badRequest(
                'Something you chose is no longer there. Refresh the page and try again.'
            ),
            1062 => HttpException::conflict('That already exists.'),
            1048 => HttpException::badRequest('Something required was left blank.'),
            default => HttpException::badRequest('That could not be saved. Check the details and try again.'),
        };
    }
}
