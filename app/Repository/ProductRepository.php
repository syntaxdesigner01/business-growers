<?php
declare(strict_types=1);

namespace App\Repository;

use App\Support\Database;
use App\Support\Interest;

/**
 * The product catalogue and its rates.
 *
 * Rates are read-only everywhere in the app. They are the agreement with the client,
 * and an account keeps the rate it was opened on regardless of what this table says
 * later, so letting an admin edit one here would only mislead.
 */
final class ProductRepository
{
    /** @param bool $onlyActive leave false for the settings screen, true for pickers */
    public function all(bool $onlyActive = false): array
    {
        $products = Database::select(
            'SELECT * FROM products' . ($onlyActive ? ' WHERE active = 1' : '') . ' ORDER BY sort_order'
        );
        $terms = Database::select('SELECT * FROM product_terms ORDER BY product_id, sort_order');

        $byProduct = [];
        foreach ($terms as $t) {
            $byProduct[(int) $t['product_id']][] = [
                'term_months' => (int) $t['term_months'],
                'rate_pct'    => (float) $t['rate_pct'],
                'label'       => $t['label'],
            ];
        }

        return array_map(static function (array $p) use ($byProduct): array {
            return [
                'id'            => (int) $p['id'],
                'code'          => $p['code'],
                'name'          => $p['name'],
                'family'        => $p['family'],
                'holder'        => $p['holder'],
                'requires_term' => (bool) $p['requires_term'],
                'has_target'    => (bool) $p['has_target'],
                'withdraw_at_will' => (bool) $p['withdraw_at_will'],
                'allow_rollover'   => (bool) $p['allow_rollover'],
                'blurb'         => $p['blurb'],
                'active'        => (bool) $p['active'],
                'terms'         => $byProduct[(int) $p['id']] ?? [],
            ];
        }, $products);
    }

    public function find(int $id): ?array
    {
        foreach ($this->all() as $product) {
            if ($product['id'] === $id) {
                return $product;
            }
        }
        return null;
    }

    /**
     * What the public site shows: name, one line, and the terms on offer. No internal
     * flags, and nothing that is switched off.
     */
    public function publicList(): array
    {
        return array_map(static fn (array $p): array => [
            'code'  => $p['code'],
            'name'  => $p['name'],
            'blurb' => $p['blurb'],
            'terms' => array_map(static fn (array $t): array => [
                'term_months' => $t['term_months'],
                'rate_pct'    => $t['rate_pct'],
                'label'       => $t['label'],
            ], $p['terms']),
        ], $this->all(true));
    }

    /**
     * "If I put in X on this product for this term, what do I collect?" — the public
     * calculator and the admin's open-an-account summary both run off this.
     */
    public function quote(string $code, int $termMonths, int $amount): ?array
    {
        $product = null;
        foreach ($this->all(true) as $p) {
            if ($p['code'] === $code) {
                $product = $p;
                break;
            }
        }
        if ($product === null) {
            return null;
        }

        $term = null;
        foreach ($product['terms'] as $t) {
            if ($t['term_months'] === $termMonths) {
                $term = $t;
                break;
            }
        }
        $term ??= $product['terms'][0] ?? null;
        if ($term === null) {
            return null;
        }

        $interest = Interest::flat($amount, $term['rate_pct']);
        return [
            'product'     => $product['code'],
            'name'        => $product['name'],
            'term_months' => $term['term_months'],
            'term_label'  => $term['label'],
            'rate_pct'    => $term['rate_pct'],
            'amount'      => $amount,
            'interest'    => $interest,
            'payout'      => $amount + $interest,
            // Said plainly, because the old site advertised a fee that never existed again.
            'fee'         => 0,
            'matures_on'  => Interest::maturityDate(date('Y-m-d'), $term['term_months']),
        ];
    }
}
