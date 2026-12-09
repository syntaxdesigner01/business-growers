<?php
declare(strict_types=1);

namespace App\Service;

use App\Auth\Auth;
use App\Http\HttpException;
use App\Support\Audit;
use App\Support\Database;
use App\Support\EmailTemplate;
use App\Support\Ids;

/**
 * Onboarding savers. A collector can only *request* a saver — the request sits as `pending`
 * until an admin verifies it in Users → Onboarding.
 */
final class CustomerService
{
    public function __construct(private AccountService $accounts = new AccountService())
    {
    }

    /**
     * There is no agreed daily amount: a saver puts in what they like, when they like.
     * An account is optional here — pass `account` to open one in the same breath, or
     * open one later from Users → Accounts.
     *
     * @param array{full_name:string,phone:string,market_id:int,stall?:string|null,
     *              trade?:string|null,collector_id?:int|null,
     *              account?:array{product:string|int,term_months?:int,target_amount?:int|null,
     *                             package_id?:int|null}|null} $data
     */
    public function create(array $data, array $actor): array
    {
        return Database::transaction(function () use ($data, $actor) {
            $actorId = (int) $actor['id'];
            $isCollector = $actor['role'] === 'collector';

            $phone = Auth::normalisePhone($data['phone']);
            if (strlen($phone) < 10) {
                throw HttpException::badRequest('Enter a full phone number.');
            }
            // A collector always requests for their own market and own round.
            $collectorId = $isCollector ? $actorId : ($data['collector_id'] ?? null);
            $marketId    = $isCollector && $actor['market_id'] !== null ? (int) $actor['market_id'] : (int) $data['market_id'];

            $email = trim((string) ($data['email'] ?? ''));

            $code = Ids::customerCode();
            $id = Database::insert('customers', [
                'customer_code' => $code,
                'full_name'     => $data['full_name'],
                'phone'         => $phone,
                'email'         => $email === '' ? null : strtolower($email),
                'market_id'     => $marketId,
                'stall'         => $data['stall'] ?? null,
                'trade'         => $data['trade'] ?? null,
                'collector_id'  => $collectorId,
                // Only the office can activate a saver.
                'status'        => $isCollector ? 'pending' : 'active',
                'requested_by'  => $isCollector ? $actorId : null,
                'approved_by'   => $isCollector ? null : $actorId,
                'approved_at'   => $isCollector ? null : date('Y-m-d H:i:s'),
            ]);

            // A collector can only request a saver, so there is nobody active to open an
            // account for yet; the office does that when it verifies them.
            if (!$isCollector && !empty($data['account'])) {
                $this->accounts->open(
                    ((array) $data['account']) + ['customer_id' => $id, 'collector_id' => $collectorId],
                    $actorId
                );
            }

            Audit::log($actorId, $isCollector ? 'customer.request' : 'customer.create', 'customer:' . $id, [
                'code' => $code,
                'name' => $data['full_name'],
            ]);

            // A collector's request still waits for the office to verify() — that's where
            // this fires for them. The office creating a saver directly is already "done",
            // so the welcome note goes out from here instead.
            if (!$isCollector) {
                $this->notifyApproved($id, $actorId);
            }

            return ['id' => $id, 'code' => $code, 'status' => $isCollector ? 'pending' : 'active'];
        });
    }

    /** Admin verifies a saver a collector sent in. */
    public function verify(int $customerId, int $actorId): void
    {
        Database::transaction(function () use ($customerId, $actorId) {
            $customer = $this->lock($customerId);
            if ($customer['status'] !== 'pending') {
                throw HttpException::conflict('That saver has already been verified.');
            }
            Database::update('customers', [
                'status'      => 'active',
                'approved_by' => $actorId,
                'approved_at' => date('Y-m-d H:i:s'),
            ], 'id = :id', ['id' => $customerId]);
            Audit::log($actorId, 'customer.verify', 'customer:' . $customerId, ['code' => $customer['customer_code']]);
        });

        $this->notifyApproved($customerId, $actorId);
    }

    /**
     * Best-effort: most savers have no email on file, so this just stays queued for them
     * (see MessageService::trySend) — only actually sent when the office has added one.
     * Called from both create() (the office adding a saver directly, already active) and
     * verify() (a collector's request, just approved) — the one moment a saver becomes
     * active is the one welcome note, whichever path got them there.
     */
    private function notifyApproved(int $customerId, int $actorId): void
    {
        $customer = Database::first('SELECT * FROM customers WHERE id = :id', ['id' => $customerId]);
        $accounts = Database::select(
            "SELECT p.name, pt.label
               FROM accounts a
               JOIN products p ON p.id = a.product_id
          LEFT JOIN product_terms pt ON pt.product_id = a.product_id AND pt.term_months = a.term_months
              WHERE a.customer_id = :id AND a.status IN ('active','matured')
              ORDER BY p.sort_order",
            ['id' => $customerId]
        );
        $named = array_map(
            static fn (array $r): string => $r['label'] !== null ? $r['name'] . ' · ' . $r['label'] : $r['name'],
            $accounts
        );
        $mail = EmailTemplate::customerApproved($customer['full_name'], $named);
        (new MessageService())->queue('in_app', 'customer:' . $customerId, $mail['text'], $actorId, $mail['subject'], $mail['html']);
    }

    /** Admin declines a saver a collector sent in — the request stays on record, not deleted. */
    public function decline(int $customerId, int $actorId): void
    {
        Database::transaction(function () use ($customerId, $actorId) {
            $customer = $this->lock($customerId);
            if ($customer['status'] !== 'pending') {
                throw HttpException::conflict('That saver has already been verified.');
            }
            Database::update('customers', [
                'status'      => 'declined',
                'approved_by' => $actorId,
                'approved_at' => date('Y-m-d H:i:s'),
            ], 'id = :id', ['id' => $customerId]);
            Audit::log($actorId, 'customer.decline', 'customer:' . $customerId, ['code' => $customer['customer_code']]);
        });
    }

    /** Full KYC — filled in by the office, not the collector. A photo is optional and additive. */
    public function updateKyc(int $customerId, array $fields, int $actorId): void
    {
        $this->lock($customerId);
        $allowed = ['bvn', 'nin', 'state_of_origin', 'lga_of_origin', 'state_of_residence', 'home_address', 'photo_path'];
        // Drop null entries (an untouched field in a partial edit) so they don't overwrite
        // whatever was already saved there — only fields actually provided this time apply.
        $data = array_filter(array_intersect_key($fields, array_flip($allowed)), static fn ($v) => $v !== null);
        if ($data === []) {
            throw HttpException::badRequest('Nothing to save.');
        }
        Database::transaction(function () use ($customerId, $data, $actorId) {
            $exists = Database::value('SELECT 1 FROM customer_kyc WHERE customer_id = :id', ['id' => $customerId]);
            if ($exists) {
                Database::update('customer_kyc', $data, 'customer_id = :id', ['id' => $customerId]);
            } else {
                Database::insert('customer_kyc', ['customer_id' => $customerId] + $data);
            }
            Audit::log($actorId, 'customer.kyc', 'customer:' . $customerId, array_keys($data));
        });
    }

    public function update(int $customerId, array $fields, int $actorId): void
    {
        $allowed = ['full_name', 'phone', 'email', 'stall', 'trade', 'market_id', 'collector_id'];
        $data = array_intersect_key($fields, array_flip($allowed));
        if ($data === []) {
            throw HttpException::badRequest('Nothing to change.');
        }
        if (isset($data['phone'])) {
            $data['phone'] = Auth::normalisePhone((string) $data['phone']);
        }
        Database::transaction(function () use ($customerId, $data, $actorId) {
            $this->lock($customerId);
            Database::update('customers', $data, 'id = :id', ['id' => $customerId]);
            Audit::log($actorId, 'customer.update', 'customer:' . $customerId, array_keys($data));
        });
    }

    /** Savers are never deleted: a closed saver keeps their history. */
    public function setStatus(int $customerId, string $status, int $actorId): void
    {
        if (!in_array($status, ['active', 'paused', 'closed'], true)) {
            throw HttpException::badRequest('Unknown status.');
        }
        Database::transaction(function () use ($customerId, $status, $actorId) {
            $this->lock($customerId);
            Database::update('customers', ['status' => $status], 'id = :id', ['id' => $customerId]);
            Audit::log($actorId, 'customer.status', 'customer:' . $customerId, ['status' => $status]);
        });
    }

    private function lock(int $id): array
    {
        $customer = Database::first('SELECT * FROM customers WHERE id = :id FOR UPDATE', ['id' => $id]);
        if ($customer === null) {
            throw HttpException::notFound('That saver does not exist.');
        }
        return $customer;
    }
}
