<?php
declare(strict_types=1);

namespace App\Support;

/** Reads and writes the `settings` table. Values are strings; some are deliberately 'TBD'. */
final class Settings
{
    private static ?array $cache = null;

    /** @return array<string,string> */
    public static function all(): array
    {
        if (self::$cache === null) {
            self::$cache = [];
            foreach (Database::select('SELECT `key`, `value` FROM settings') as $row) {
                self::$cache[$row['key']] = (string) $row['value'];
            }
        }
        return self::$cache;
    }

    public static function get(string $key, ?string $default = null): ?string
    {
        return self::all()[$key] ?? $default;
    }

    public static function int(string $key, int $default): int
    {
        $value = self::get($key);
        return is_numeric($value) ? (int) $value : $default;
    }

    /**
     * How long a saver must wait between asking for their money and being paid.
     * The client set this at 48 hours; it was 7 days in the first build.
     */
    public static function withdrawalNoticeHours(): int
    {
        return self::int('withdrawal_notice_hours', 48);
    }

    /**
     * What one SMS alert costs. This is the only thing the co-op charges for —
     * there is no joining fee, no monthly fee, no cash-out fee and no payout fee.
     */
    public static function smsUnitCost(): int
    {
        return self::int('sms_unit_cost', 4);
    }

    /** Smallest amount an account can be opened with. Zero unless the client sets one. */
    public static function minOpeningAmount(): int
    {
        return self::int('min_opening_amount', 0);
    }

    public static function set(string $key, string $value): void
    {
        Database::execute(
            'INSERT INTO settings (`key`, `value`) VALUES (:k, :v) ON DUPLICATE KEY UPDATE `value` = :v2',
            ['k' => $key, 'v' => $value, 'v2' => $value]
        );
        self::$cache = null;
    }
}
