<?php
declare(strict_types=1);

namespace App\Repository;

use App\Support\Database;

/** Money going out to savers. */
final class WithdrawalRepository
{
    private const SELECT = "SELECT w.*,
            c.full_name AS customer, c.customer_code,
            g.name AS group_name, g.group_code,
            m.name AS market,
            a.account_no, a.matures_on, pr.code AS product_code, pr.name AS product_name,
            pt.label AS term_label,
            d.full_name AS decided_by_name
        FROM withdrawals w
        LEFT JOIN customers c ON c.id = w.customer_id
        LEFT JOIN saving_groups g ON g.id = w.group_id
        LEFT JOIN markets m ON m.id = c.market_id
        LEFT JOIN accounts a ON a.id = w.account_id
        LEFT JOIN products pr ON pr.id = a.product_id
        LEFT JOIN product_terms pt ON pt.product_id = a.product_id AND pt.term_months = a.term_months
        LEFT JOIN staff d ON d.id = w.decided_by";

    public function all(?string $status = null): array
    {
        $rows = Database::select(
            self::SELECT . ($status !== null ? ' WHERE w.status = :status' : '') . ' ORDER BY w.created_at DESC',
            $status !== null ? ['status' => $status] : []
        );
        return array_map([$this, 'shape'], $rows);
    }

    public function find(int $id): ?array
    {
        $row = Database::first(self::SELECT . ' WHERE w.id = :id', ['id' => $id]);
        return $row === null ? null : $this->shape($row);
    }

    /** @return array<string,int> */
    public function countsByStatus(): array
    {
        $counts = ['pending' => 0, 'approved' => 0, 'declined' => 0, 'paid' => 0];
        foreach (Database::select('SELECT status, COUNT(*) AS n FROM withdrawals GROUP BY status') as $row) {
            $counts[$row['status']] = (int) $row['n'];
        }
        return $counts;
    }

    public function paidThisMonth(): int
    {
        return (int) Database::value(
            "SELECT COALESCE(SUM(amount + interest_amount), 0) FROM withdrawals
             WHERE status = 'paid' AND decided_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')"
        );
    }

    /** Approved payouts still inside their 48 hours' notice. */
    public function waitingOnNotice(): int
    {
        return (int) Database::value(
            "SELECT COUNT(*) FROM withdrawals
              WHERE status IN ('pending','approved') AND payable_from > NOW()"
        );
    }

    /** Interest we have promised but not yet paid out. */
    public function interestDue(): int
    {
        return (int) Database::value(
            "SELECT COALESCE(SUM(interest_amount), 0) FROM withdrawals WHERE status IN ('pending','approved')"
        );
    }

    private function shape(array $r): array
    {
        $payableFrom = $r['payable_from'];
        $amount   = (int) $r['amount'];
        $interest = (int) $r['interest_amount'];

        return [
            'id'          => (int) $r['id'],
            'reference'   => $r['reference'],
            // A group payout has the group's name where the saver's would be.
            'customer'    => $r['customer'] ?? $r['group_name'],
            'customer_id' => $r['customer_id'] === null ? null : (int) $r['customer_id'],
            'customer_code' => $r['customer_code'] ?? $r['group_code'],
            'group_id'    => $r['group_id'] === null ? null : (int) $r['group_id'],
            'account_id'  => $r['account_id'] === null ? null : (int) $r['account_id'],
            'account_no'  => $r['account_no'],
            'product'     => $r['product_code'],
            'product_name' => $r['product_name'],
            'term_label'  => $r['term_label'],
            'market'      => $r['market'],
            'kind'        => $r['kind'],
            'amount'      => $amount,
            'interest'    => $interest,
            // Nothing is deducted — the payout is simply the two added together.
            'payout'      => $amount + $interest,
            'method'      => $r['method'],
            'bank_name'   => $r['bank_name'],
            'account_no_bank' => $r['account_no'],
            'status'      => $r['status'],
            'early'       => $r['kind'] === 'early',
            'notice_at'   => $r['notice_at'],
            'payable_from' => $payableFrom,
            // Approving is allowed straight away; paying waits for the 48 hours.
            'payable_now' => $payableFrom === null || strtotime((string) $payableFrom) <= time(),
            'decided_by'  => $r['decided_by_name'],
            'decided_at'  => $r['decided_at'],
            'created_at'  => $r['created_at'],
        ];
    }
}
