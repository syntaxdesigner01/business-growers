<?php
declare(strict_types=1);

namespace App\Support;

/**
 * Interest, the co-op's way.
 *
 * Every rate in the product catalogue is FLAT for the whole term, never per annum: a
 * one-year fixed deposit at 15% pays 15% of the sum, not 15% a year compounded. The
 * rate is snapshotted onto the account when it opens (`accounts.rate_pct`), so a later
 * change to the catalogue never re-prices an agreement that is already running.
 *
 * Nothing accrues. There is no daily ledger and no cron: interest is worked out once,
 * at payout, and what was actually credited is recorded on the withdrawal. That way the
 * figures cannot drift from the money.
 *
 * Pure arithmetic, no database — callable from a service, a controller or a quote.
 */
final class Interest
{
    /** The flat rate applied to a base amount, rounded half-up to whole naira. */
    public static function flat(int $base, float $ratePct): int
    {
        if ($base <= 0 || $ratePct <= 0) {
            return 0;
        }
        return (int) round($base * $ratePct / 100);
    }

    /**
     * What an account earns if it is paid out now.
     *
     * A term product that has not reached `matures_on` earns nothing: breaking the
     * agreed period returns the principal, with no interest and no penalty. Products
     * with no agreed period (individual, target, at-will group) have `matures_on` NULL
     * and earn their rate whenever they are paid out.
     *
     * @param array<string,mixed> $account A row from `accounts`.
     */
    public static function earned(array $account, ?string $asOf = null): int
    {
        $rate = (float) ($account['rate_pct'] ?? 0);
        if ($rate <= 0) {
            return 0;
        }

        // A fixed deposit earns on the lump sum it was opened with; everything else
        // earns on what the saver has actually put in.
        $principal = (int) ($account['principal'] ?? 0);
        $base = $principal > 0 ? $principal : (int) ($account['balance'] ?? 0);
        if ($base <= 0) {
            return 0;
        }

        $matures = $account['matures_on'] ?? null;
        if ($matures !== null && ($asOf ?? date('Y-m-d')) < $matures) {
            return 0;
        }

        return self::flat($base, $rate);
    }

    /** True when a term account has not yet run its course. */
    public static function isEarly(array $account, ?string $asOf = null): bool
    {
        $matures = $account['matures_on'] ?? null;
        return $matures !== null && ($asOf ?? date('Y-m-d')) < $matures;
    }

    /** opened_on + term_months, or null for a product with no agreed period. */
    public static function maturityDate(string $openedOn, int $termMonths): ?string
    {
        if ($termMonths <= 0) {
            return null;
        }
        return date('Y-m-d', (int) strtotime($openedOn . ' +' . $termMonths . ' months'));
    }
}
