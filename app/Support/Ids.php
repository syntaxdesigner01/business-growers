<?php
declare(strict_types=1);

namespace App\Support;

/**
 * All customer codes, staff codes and transaction references are generated here.
 * Nothing in the product lets a user type one in.
 */
final class Ids
{
    /** BG-C-0142 — next free number, not a count, so deleted rows never cause a clash. */
    public static function customerCode(): string
    {
        return self::sequence('customers', 'customer_code', 'BG-C-');
    }

    /** BG-S-0007 */
    public static function staffCode(): string
    {
        return self::sequence('staff', 'staff_code', 'BG-S-');
    }

    /** BG-A-0142 — one per account, and a saver may hold several. */
    public static function accountNo(): string
    {
        return self::sequence('accounts', 'account_no', 'BG-A-');
    }

    /** BG-G-0007 — a group that saves as one corporate account. */
    public static function groupCode(): string
    {
        return self::sequence('saving_groups', 'group_code', 'BG-G-');
    }

    /** SAV-261026-YQEVV2SB — prefix, the posting date, then 8 random uppercase alphanumerics. */
    public static function reference(string $prefix, ?string $date = null): string
    {
        $day = date('ymd', $date !== null ? (int) strtotime($date) : time());
        do {
            $ref = strtoupper($prefix) . '-' . $day . '-' . self::random(8);
        } while (self::referenceTaken($ref));
        return $ref;
    }

    private static function referenceTaken(string $ref): bool
    {
        foreach (['postings', 'withdrawals', 'loans', 'remittances'] as $table) {
            if (Database::value("SELECT 1 FROM `{$table}` WHERE reference = :r", ['r' => $ref])) {
                return true;
            }
        }
        return false;
    }

    private static function sequence(string $table, string $column, string $prefix): string
    {
        $max = (int) Database::value(
            "SELECT COALESCE(MAX(CAST(SUBSTRING(`{$column}`, :len) AS UNSIGNED)), 0) FROM `{$table}`
             WHERE `{$column}` LIKE :like",
            ['len' => strlen($prefix) + 1, 'like' => $prefix . '%']
        );
        return $prefix . str_pad((string) ($max + 1), 4, '0', STR_PAD_LEFT);
    }

    /** A 4-character sign-in PIN for a collector — system-generated, never typed by an admin. */
    public static function pin(): string
    {
        // No 0/O or 1/I: easy to misread off a phone screen.
        $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        $out = '';
        for ($i = 0; $i < 4; $i++) {
            $out .= $alphabet[random_int(0, strlen($alphabet) - 1)];
        }
        return $out;
    }

    private static function random(int $length): string
    {
        $alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        $out = '';
        for ($i = 0; $i < $length; $i++) {
            $out .= $alphabet[random_int(0, strlen($alphabet) - 1)];
        }
        return $out;
    }
}
