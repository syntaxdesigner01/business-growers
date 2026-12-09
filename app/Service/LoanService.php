<?php
declare(strict_types=1);

namespace App\Service;

use App\Http\HttpException;
use App\Support\Audit;
use App\Support\Database;
use App\Support\Ids;
use App\Support\Interest;

/**
 * Credit: the two products where money goes out to a member.
 *
 *  - **Micro credit** — a loan to a saver or a group, 4% flat over the agreed period.
 *  - **Business goal** — the co-op buys the commodity or property and the member repays
 *    it in instalments at 50%.
 *
 * The rate is never typed in. It comes from the product's term row, so an admin cannot
 * agree a different one by accident, and the figure on the record always matches what
 * the client agreed.
 */
final class LoanService
{
    /** The 36 states plus the FCT — the only values the state dropdown accepts. */
    public const STATES = [
        'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
        'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'Federal Capital Territory',
        'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos',
        'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto',
        'Taraba', 'Yobe', 'Zamfara',
    ];

    private const KYC_FIELDS = [
        'date_of_birth', 'gender', 'home_address', 'state_of_residence', 'next_of_kin_name',
        'next_of_kin_phone', 'id_type', 'id_number', 'bvn', 'business_name', 'business_address',
        'monthly_income', 'guarantor_name', 'guarantor_phone', 'guarantor_address', 'guarantor_relation',
    ];

    /**
     * @param array{product?:string|int,customer_id?:int|null,group_id?:int|null,amount:int,
     *              term_months:int,purpose?:string|null,item_description?:string|null,
     *              item_cost?:int|null,status?:string,kyc?:array<string,mixed>} $data
     */
    public function create(array $data, int $actorId): array
    {
        return Database::transaction(function () use ($data, $actorId) {
            $product = $this->creditProduct($data['product'] ?? 'micro_credit');

            $customerId = isset($data['customer_id']) ? (int) $data['customer_id'] : null;
            $groupId    = isset($data['group_id']) ? (int) $data['group_id'] : null;
            $borrower   = $this->checkBorrower($product, $customerId, $groupId);

            // The rate belongs to the product, not to whoever fills the form.
            $rate = $this->rateFor($product);

            $reference = Ids::reference('LN');
            $id = Database::insert('loans', [
                'reference'     => $reference,
                'product_id'    => (int) $product['id'],
                'customer_id'   => $customerId,
                'group_id'      => $groupId,
                'amount'        => (int) $data['amount'],
                'interest_rate' => $rate,
                'term_months'   => (int) $data['term_months'],
                'purpose'       => $data['purpose'] ?? null,
                'item_description' => $data['item_description'] ?? null,
                'item_cost'     => isset($data['item_cost']) ? (int) $data['item_cost'] : null,
                // A draft is a half-filled form; 'pending' sends it to approval.
                'status'        => ($data['status'] ?? 'pending') === 'draft' ? 'draft' : 'pending',
                'balance'       => 0,
                'created_by'    => $actorId,
            ]);

            $this->saveKyc($id, $data['kyc'] ?? []);
            Audit::log($actorId, 'loan.create', 'loan:' . $id, [
                'reference' => $reference,
                'product'   => $product['code'],
                'borrower'  => $borrower,
                'amount'    => (int) $data['amount'],
                'rate'      => $rate,
            ]);

            return ['id' => $id, 'reference' => $reference, 'interest_rate' => $rate];
        });
    }

    /** Micro credit or business goal — the only two products money goes out on. */
    private function creditProduct(string|int $key): array
    {
        $product = is_int($key) || ctype_digit((string) $key)
            ? Database::first('SELECT * FROM products WHERE id = :k', ['k' => (int) $key])
            : Database::first('SELECT * FROM products WHERE code = :k', ['k' => $key]);

        if ($product === null) {
            throw HttpException::notFound('That product does not exist.');
        }
        if ($product['family'] !== 'credit') {
            throw HttpException::badRequest($product['name'] . ' is not a credit product.');
        }
        return $product;
    }

    /** The flat rate the client agreed for this product: 4% micro credit, 50% business goal. */
    private function rateFor(array $product): float
    {
        $term = Database::first(
            'SELECT rate_pct FROM product_terms WHERE product_id = :p ORDER BY sort_order LIMIT 1',
            ['p' => (int) $product['id']]
        );
        if ($term === null) {
            throw HttpException::badRequest($product['name'] . ' has no rate set up.');
        }
        return (float) $term['rate_pct'];
    }

    /** A loan goes to one active saver or one active group, never both. */
    private function checkBorrower(array $product, ?int $customerId, ?int $groupId): string
    {
        if (($customerId === null) === ($groupId === null)) {
            throw HttpException::badRequest('A loan goes to one saver or one group, not both.');
        }

        if ($groupId !== null) {
            if ($product['holder'] === 'individual') {
                throw HttpException::badRequest($product['name'] . ' is for one saver, not a group.');
            }
            $group = Database::first('SELECT name, status FROM saving_groups WHERE id = :id', ['id' => $groupId]);
            if ($group === null) {
                throw HttpException::notFound('That group does not exist.');
            }
            if ($group['status'] !== 'active') {
                throw HttpException::badRequest('Only an active group can borrow.');
            }
            return (string) $group['name'];
        }

        $customer = Database::first('SELECT full_name, status FROM customers WHERE id = :id', ['id' => $customerId]);
        if ($customer === null) {
            throw HttpException::notFound('That saver does not exist.');
        }
        if ($customer['status'] !== 'active') {
            throw HttpException::badRequest('Only an active saver can apply for a loan.');
        }
        return (string) $customer['full_name'];
    }

    public function saveKyc(int $loanId, array $kyc): void
    {
        $data = array_intersect_key($kyc, array_flip(self::KYC_FIELDS));

        if (!empty($data['state_of_residence']) && !in_array($data['state_of_residence'], self::STATES, true)) {
            throw HttpException::badRequest('Pick a Nigerian state from the list.');
        }
        if (!empty($data['bvn']) && !preg_match('/^\d{11}$/', (string) $data['bvn'])) {
            throw HttpException::badRequest('A BVN is 11 digits.');
        }

        $consent = $kyc['consent_given'] ?? null;
        if ($consent !== null) {
            $data['consent_given'] = $consent ? 1 : 0;
            $data['consent_at']    = $consent ? date('Y-m-d H:i:s') : null;
        }

        $existing = Database::value('SELECT 1 FROM loan_kyc WHERE loan_id = :id', ['id' => $loanId]);
        if ($existing) {
            if ($data !== []) {
                Database::update('loan_kyc', $data, 'loan_id = :id', ['id' => $loanId]);
            }
            return;
        }
        Database::insert('loan_kyc', $data + ['loan_id' => $loanId]);
    }

    /**
     * Approval is the super admin's call by default (the roles matrix can change that).
     * There is no rate to set here — it came from the product when the loan was raised.
     */
    public function approve(int $loanId, int $actorId): void
    {
        Database::transaction(function () use ($loanId, $actorId) {
            $loan = $this->lock($loanId);
            if ($loan['status'] !== 'pending') {
                throw HttpException::conflict('Only a pending application can be approved.');
            }
            $kyc = Database::first('SELECT consent_given FROM loan_kyc WHERE loan_id = :id', ['id' => $loanId]);
            if (!($kyc['consent_given'] ?? false)) {
                throw HttpException::badRequest("The saver's consent is not recorded yet.");
            }
            Database::update('loans', [
                'status'     => 'approved',
                'decided_by' => $actorId,
                'decided_at' => date('Y-m-d H:i:s'),
            ], 'id = :id', ['id' => $loanId]);
            Audit::log($actorId, 'loan.approve', 'loan:' . $loanId, ['reference' => $loan['reference']]);
        });
    }

    public function decline(int $loanId, int $actorId, ?string $reason = null): void
    {
        Database::transaction(function () use ($loanId, $actorId, $reason) {
            $loan = $this->lock($loanId);
            if (!in_array($loan['status'], ['pending', 'draft'], true)) {
                throw HttpException::conflict('That application has already been decided.');
            }
            Database::update('loans', [
                'status'     => 'declined',
                'decided_by' => $actorId,
                'decided_at' => date('Y-m-d H:i:s'),
            ], 'id = :id', ['id' => $loanId]);
            Audit::log($actorId, 'loan.decline', 'loan:' . $loanId, ['reference' => $loan['reference'], 'reason' => $reason]);
        });
    }

    /** The money has gone out: the loan becomes active and carries principal plus interest. */
    public function disburse(int $loanId, int $actorId): void
    {
        Database::transaction(function () use ($loanId, $actorId) {
            $loan = $this->lock($loanId);
            if ($loan['status'] !== 'approved') {
                throw HttpException::conflict('Approve the loan before paying it out.');
            }
            $amount  = (int) $loan['amount'];
            $balance = $amount + Interest::flat($amount, (float) $loan['interest_rate']);
            Database::update('loans', [
                'status'       => 'active',
                'balance'      => $balance,
                'disbursed_at' => date('Y-m-d H:i:s'),
            ], 'id = :id', ['id' => $loanId]);
            Audit::log($actorId, 'loan.disburse', 'loan:' . $loanId, ['reference' => $loan['reference'], 'balance' => $balance]);
        });
    }

    public function recordRepayment(int $loanId, int $amount, int $actorId, ?int $collectorId = null): array
    {
        return Database::transaction(function () use ($loanId, $amount, $actorId, $collectorId) {
            $loan = $this->lock($loanId);
            if ($loan['status'] !== 'active') {
                throw HttpException::conflict('That loan is not running.');
            }
            if ($amount > (int) $loan['balance']) {
                throw HttpException::badRequest('That is more than the loan still owes.');
            }

            Database::insert('loan_repayments', [
                'loan_id'      => $loanId,
                'amount'       => $amount,
                'collector_id' => $collectorId,
                'paid_at'      => date('Y-m-d H:i:s'),
            ]);

            $balance = (int) $loan['balance'] - $amount;
            Database::update('loans', [
                'balance' => $balance,
                'status'  => $balance === 0 ? 'repaid' : 'active',
            ], 'id = :id', ['id' => $loanId]);

            Audit::log($actorId, 'loan.repayment', 'loan:' . $loanId, ['amount' => $amount, 'balance' => $balance]);
            return ['balance' => $balance, 'repaid' => $balance === 0];
        });
    }

    private function lock(int $id): array
    {
        $loan = Database::first('SELECT * FROM loans WHERE id = :id FOR UPDATE', ['id' => $id]);
        if ($loan === null) {
            throw HttpException::notFound('That loan does not exist.');
        }
        return $loan;
    }
}
