<?php
declare(strict_types=1);

namespace App\Repository;

use App\Support\Database;

/** The loan book and the KYC captured with each application. */
final class LoanRepository
{
    private const SELECT = "SELECT l.*,
            c.full_name AS customer, c.customer_code, c.phone,
            g.name AS group_name, g.group_code,
            m.name AS market,
            pr.code AS product_code, pr.name AS product_name,
            COALESCE(sv.held, 0) AS savings_balance,
            cr.full_name AS created_by_name, dc.full_name AS decided_by_name
        FROM loans l
        JOIN products pr ON pr.id = l.product_id
        LEFT JOIN customers c ON c.id = l.customer_id
        LEFT JOIN saving_groups g ON g.id = l.group_id
        LEFT JOIN markets m ON m.id = c.market_id
        LEFT JOIN (
            SELECT customer_id, group_id, SUM(balance) AS held FROM accounts
             WHERE status IN ('active','matured') GROUP BY customer_id, group_id
        ) sv ON (sv.customer_id = l.customer_id OR sv.group_id = l.group_id)
        LEFT JOIN staff cr ON cr.id = l.created_by
        LEFT JOIN staff dc ON dc.id = l.decided_by";

    public function all(?string $status = null): array
    {
        $rows = Database::select(
            self::SELECT . ($status !== null ? ' WHERE l.status = :status' : '') . ' ORDER BY l.created_at DESC',
            $status !== null ? ['status' => $status] : []
        );
        return array_map([$this, 'shape'], $rows);
    }

    public function find(int $id): ?array
    {
        $row = Database::first(self::SELECT . ' WHERE l.id = :id', ['id' => $id]);
        if ($row === null) {
            return null;
        }
        $loan = $this->shape($row);
        $loan['kyc'] = Database::first('SELECT * FROM loan_kyc WHERE loan_id = :id', ['id' => $id]);
        $loan['repayments'] = array_map(
            static fn ($r) => ['id' => (int) $r['id'], 'amount' => (int) $r['amount'], 'paid_at' => $r['paid_at']],
            Database::select('SELECT id, amount, paid_at FROM loan_repayments WHERE loan_id = :id ORDER BY paid_at DESC', ['id' => $id])
        );
        return $loan;
    }

    /** @return array<string,int> */
    public function countsByStatus(): array
    {
        $counts = [];
        foreach (Database::select('SELECT status, COUNT(*) AS n FROM loans GROUP BY status') as $row) {
            $counts[$row['status']] = (int) $row['n'];
        }
        return $counts;
    }

    public function outstanding(): int
    {
        return (int) Database::value("SELECT COALESCE(SUM(balance), 0) FROM loans WHERE status = 'active'");
    }

    /** Which of the 7 KYC parts are complete, for the progress panel on the application form. */
    public function kycProgress(?array $kyc): array
    {
        $kyc ??= [];
        $filled = static function (array $keys) use ($kyc): bool {
            foreach ($keys as $key) {
                if (($kyc[$key] ?? null) === null || $kyc[$key] === '') {
                    return false;
                }
            }
            return true;
        };
        $steps = [
            'applicant' => $filled([]),
            'personal'  => $filled(['date_of_birth', 'gender', 'home_address', 'state_of_residence']),
            'identity'  => $filled(['id_type', 'id_number']),
            'business'  => $filled(['business_name', 'business_address', 'monthly_income']),
            'guarantor' => $filled(['guarantor_name', 'guarantor_phone', 'guarantor_address']),
            'request'   => $filled([]),
            'consent'   => (bool) ($kyc['consent_given'] ?? false),
        ];
        $done = count(array_filter($steps));
        return ['steps' => $steps, 'done' => $done, 'total' => count($steps), 'percent' => (int) round($done / count($steps) * 100)];
    }

    private function shape(array $r): array
    {
        return [
            'id'            => (int) $r['id'],
            'reference'     => $r['reference'],
            'product'       => $r['product_code'],
            'product_name'  => $r['product_name'],
            // A business goal or micro credit can go to a group, which stands where the
            // saver's name otherwise would.
            'borrower_kind' => $r['group_id'] !== null ? 'group' : 'individual',
            'customer'      => $r['customer'] ?? $r['group_name'],
            'customer_id'   => $r['customer_id'] === null ? null : (int) $r['customer_id'],
            'customer_code' => $r['customer_code'] ?? $r['group_code'],
            'group_id'      => $r['group_id'] === null ? null : (int) $r['group_id'],
            'phone'         => $r['phone'],
            'market'        => $r['market'],
            'amount'        => (int) $r['amount'],
            'interest_rate' => (float) $r['interest_rate'],
            'term_months'   => (int) $r['term_months'],
            'purpose'       => $r['purpose'],
            'item'          => $r['item_description'],
            'item_cost'     => $r['item_cost'] === null ? null : (int) $r['item_cost'],
            'status'        => $r['status'],
            'balance'       => (int) $r['balance'],
            'savings_balance' => (int) ($r['savings_balance'] ?? 0),
            'created_by'    => $r['created_by_name'],
            'decided_by'    => $r['decided_by_name'],
            'decided_at'    => $r['decided_at'],
            'disbursed_at'  => $r['disbursed_at'],
            'created_at'    => $r['created_at'],
        ];
    }
}
