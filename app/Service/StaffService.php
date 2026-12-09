<?php
declare(strict_types=1);

namespace App\Service;

use App\Auth\Auth;
use App\Http\HttpException;
use App\Support\Audit;
use App\Support\Database;
use App\Support\EmailTemplate;
use App\Support\Ids;

/** Staff management. Super admin only — admins run the day-to-day work instead. */
final class StaffService
{
    /**
     * Creates the staff row and its KYC record. The account sits in `pending` status — a
     * collector gets no PIN yet (that's generated on activate()), an admin's typed password
     * is stored now but they still don't sign in until activate() flips the status.
     *
     * @param array{full_name:string,phone:string,role:string,email:string,market_id?:int|null,
     *              daily_target?:int,password?:string|null,nin?:string|null,
     *              state_of_origin?:string|null,lga_of_origin?:string|null,
     *              state_of_residence?:string|null,home_address?:string|null,
     *              photo_path?:string|null} $data
     */
    public function create(array $data, int $actorId): array
    {
        $role = $data['role'];
        if (!in_array($role, ['super_admin', 'admin', 'collector'], true)) {
            throw HttpException::badRequest('Pick a role.');
        }
        $phone = Auth::normalisePhone($data['phone']);
        $email = strtolower(trim((string) ($data['email'] ?? '')));
        if ($email === '') {
            throw HttpException::badRequest('Give them an email address — it\'s how they sign in.');
        }

        if ($role === 'collector') {
            if (empty($data['market_id'])) {
                throw HttpException::badRequest('A collector works one market. Pick the market.');
            }
        } elseif (empty($data['password'])) {
            throw HttpException::badRequest('An admin needs a password.');
        }

        $phoneOwner = Database::first('SELECT id, role FROM staff WHERE phone = :p', ['p' => $phone]);
        if ($phoneOwner !== null) {
            throw HttpException::conflict($this->conflictMessage($phoneOwner, $actorId, 'phone number'));
        }
        $emailOwner = Database::first('SELECT id, role FROM staff WHERE email = :e', ['e' => $email]);
        if ($emailOwner !== null) {
            throw HttpException::conflict($this->conflictMessage($emailOwner, $actorId, 'email address'));
        }

        return Database::transaction(function () use ($data, $role, $phone, $email, $actorId) {
            $code = Ids::staffCode();
            $id = Database::insert('staff', [
                'staff_code'    => $code,
                'full_name'     => $data['full_name'],
                'phone'         => $phone,
                'email'         => $email,
                'role'          => $role,
                'market_id'     => $data['market_id'] ?? null,
                'daily_target'  => (int) ($data['daily_target'] ?? 0),
                'status'        => 'pending',
                'password_hash' => empty($data['password']) ? null : password_hash((string) $data['password'], PASSWORD_DEFAULT),
            ]);
            Database::insert('staff_kyc', [
                'staff_id'           => $id,
                'nin'                => $data['nin'] ?? null,
                'state_of_origin'    => $data['state_of_origin'] ?? null,
                'lga_of_origin'      => $data['lga_of_origin'] ?? null,
                'state_of_residence' => $data['state_of_residence'] ?? null,
                'home_address'       => $data['home_address'] ?? null,
                'photo_path'         => $data['photo_path'] ?? null,
            ]);
            Audit::log($actorId, 'staff.create', 'staff:' . $id, ['code' => $code, 'role' => $role]);
            return ['id' => $id, 'code' => $code];
        });
    }

    /**
     * The "Activate account" step: a collector gets a fresh system PIN, an admin's already-set
     * password just goes live. Either way the account becomes active and a welcome email is
     * queued — nobody ever types a collector's PIN in by hand.
     */
    public function activate(int $staffId, int $actorId): void
    {
        Database::transaction(function () use ($staffId, $actorId) {
            $staff = $this->lock($staffId);
            if ($staff['status'] !== 'pending') {
                throw HttpException::conflict($staff['full_name'] . ' is already active.');
            }
            $isCollector = $staff['role'] === 'collector';
            $pin = null;
            if ($isCollector) {
                $pin = Ids::pin();
                Database::update('staff', ['pin_hash' => password_hash($pin, PASSWORD_DEFAULT), 'status' => 'active'], 'id = :id', ['id' => $staffId]);
            } else {
                if ($staff['password_hash'] === null) {
                    throw HttpException::conflict('Set a password for this admin before activating.');
                }
                Database::update('staff', ['status' => 'active'], 'id = :id', ['id' => $staffId]);
            }
            $mail = $isCollector
                ? EmailTemplate::staffWelcomeCollector($staff['full_name'], $staff['email'], (string) $pin)
                : EmailTemplate::staffWelcomeAdmin($staff['full_name'], $staff['email']);
            (new MessageService())->queue('in_app', 'staff:' . $staffId, $mail['text'], $actorId, $mail['subject'], $mail['html']);
            Audit::log($actorId, 'staff.activate', 'staff:' . $staffId, ['role' => $staff['role']]);
        });
    }

    public function update(int $staffId, array $fields, int $actorId): void
    {
        $data = array_intersect_key($fields, array_flip(['full_name', 'email', 'phone', 'market_id', 'daily_target', 'role']));
        if (isset($data['phone'])) {
            $data['phone'] = Auth::normalisePhone((string) $data['phone']);
        }
        if (isset($data['email'])) {
            $data['email'] = $data['email'] === null ? null : strtolower(trim((string) $data['email']));
        }
        if ($data === []) {
            throw HttpException::badRequest('Nothing to change.');
        }
        Database::transaction(function () use ($staffId, $data, $actorId) {
            $this->lock($staffId);
            Database::update('staff', $data, 'id = :id', ['id' => $staffId]);
            Audit::log($actorId, 'staff.update', 'staff:' . $staffId, array_keys($data));
        });
    }

    public function setStatus(int $staffId, string $status, int $actorId): void
    {
        if (!in_array($status, ['active', 'on_leave', 'suspended'], true)) {
            throw HttpException::badRequest('Unknown status.');
        }
        if ($staffId === $actorId && $status !== 'active') {
            throw HttpException::badRequest('You cannot suspend your own account.');
        }
        Database::transaction(function () use ($staffId, $status, $actorId) {
            $staff = $this->lock($staffId);
            if ($staff['status'] === 'pending') {
                throw HttpException::conflict('This account is still pending — use "Activate account" first.');
            }
            Database::update('staff', ['status' => $status], 'id = :id', ['id' => $staffId]);
            Audit::log($actorId, 'staff.status', 'staff:' . $staffId, ['status' => $status]);
        });
    }

    /**
     * A real delete — the row is gone, so the phone/email is free to reuse. Blocked if the
     * account has any financial activity on record (that stays, nothing ever hard-deletes
     * a posting/withdrawal/loan); suspend the account instead for that case.
     */
    public function delete(int $staffId, int $actorId): void
    {
        if ($staffId === $actorId) {
            throw HttpException::badRequest('You cannot delete your own account.');
        }
        Database::transaction(function () use ($staffId, $actorId) {
            $staff = $this->lock($staffId);
            $linked = (int) Database::value(
                'SELECT
                    (SELECT COUNT(*) FROM customers WHERE collector_id = :c1 OR requested_by = :c2 OR approved_by = :c3) +
                    (SELECT COUNT(*) FROM postings WHERE collector_id = :p1 OR approved_by = :p2) +
                    (SELECT COUNT(*) FROM accounts WHERE created_by = :a1 OR closed_by = :a2 OR collector_id = :a3) +
                    (SELECT COUNT(*) FROM saving_groups WHERE collector_id = :g1 OR approved_by = :g2) +
                    (SELECT COUNT(*) FROM withdrawals WHERE requested_by = :w1 OR decided_by = :w2) +
                    (SELECT COUNT(*) FROM loans WHERE created_by = :l1 OR decided_by = :l2) +
                    (SELECT COUNT(*) FROM loan_repayments WHERE collector_id = :lr1) +
                    (SELECT COUNT(*) FROM remittances WHERE collector_id = :r1 OR confirmed_by = :r2) +
                    (SELECT COUNT(*) FROM messages WHERE sent_by = :m1)',
                [
                    'c1' => $staffId, 'c2' => $staffId, 'c3' => $staffId,
                    'p1' => $staffId, 'p2' => $staffId,
                    'a1' => $staffId, 'a2' => $staffId, 'a3' => $staffId,
                    'g1' => $staffId, 'g2' => $staffId,
                    'w1' => $staffId, 'w2' => $staffId,
                    'l1' => $staffId, 'l2' => $staffId,
                    'lr1' => $staffId,
                    'r1' => $staffId, 'r2' => $staffId,
                    'm1' => $staffId,
                ]
            );
            if ($linked > 0) {
                throw HttpException::conflict(
                    "{$staff['full_name']} has savers, postings or other activity on record and can't be deleted. Suspend the account instead."
                );
            }
            Database::execute('DELETE FROM staff WHERE id = :id', ['id' => $staffId]);
            Audit::log($actorId, 'staff.delete', 'staff:' . $staffId, ['code' => $staff['staff_code']]);
        });
    }

    /**
     * Admin password reset (admin types the new one) or collector PIN reset (the system
     * generates a fresh one — nobody types a collector's PIN in by hand, ever). Either way
     * the account is re-notified by email.
     */
    public function resetCredential(int $staffId, ?string $secret, int $actorId): void
    {
        $staff = $this->lock($staffId);
        $isCollector = $staff['role'] === 'collector';
        if ($isCollector) {
            $pin = Ids::pin();
            Database::update('staff', ['pin_hash' => password_hash($pin, PASSWORD_DEFAULT)], 'id = :id', ['id' => $staffId]);
            $mail = EmailTemplate::pinReset($staff['full_name'], $pin);
            (new MessageService())->queue('in_app', 'staff:' . $staffId, $mail['text'], $actorId, $mail['subject'], $mail['html']);
        } else {
            if ($secret === null || strlen($secret) < 8) {
                throw HttpException::badRequest('A password needs at least 8 characters.');
            }
            Database::update('staff', ['password_hash' => password_hash($secret, PASSWORD_DEFAULT)], 'id = :id', ['id' => $staffId]);
        }
        Audit::log($actorId, $isCollector ? 'staff.reset_pin' : 'staff.reset_password', 'staff:' . $staffId);
    }

    /** Settings → markets. A market is just where collectors and savers are grouped. */
    public function createMarket(string $name, string $lga, string $state, int $actorId): array
    {
        $name = trim($name);
        $lga = trim($lga);
        $state = trim($state);
        if ($name === '') {
            throw HttpException::badRequest('Give the market a name.');
        }
        if (!in_array($state, LoanService::STATES, true)) {
            throw HttpException::badRequest('Pick a state.');
        }
        if ($lga === '') {
            throw HttpException::badRequest('Pick a local government.');
        }
        if (Database::value('SELECT 1 FROM markets WHERE name = :n', ['n' => $name])) {
            throw HttpException::conflict('A market with that name already exists.');
        }
        $id = Database::insert('markets', [
            'name'  => $name,
            'lga'   => $lga,
            'state' => $state,
        ]);
        Audit::log($actorId, 'market.create', 'market:' . $id, ['name' => $name, 'lga' => $lga, 'state' => $state]);
        return ['id' => $id, 'name' => $name];
    }

    public function deleteMarket(int $marketId, int $actorId): void
    {
        $market = Database::first('SELECT * FROM markets WHERE id = :id', ['id' => $marketId]);
        if ($market === null) {
            throw HttpException::notFound('That market does not exist.');
        }
        // Every staff row with this market_id blocks the delete at the FK level, soft-deleted or not.
        $staffCount = (int) Database::value(
            'SELECT COUNT(*) FROM staff WHERE market_id = :id',
            ['id' => $marketId]
        );
        $customerCount = (int) Database::value(
            'SELECT COUNT(*) FROM customers WHERE market_id = :id',
            ['id' => $marketId]
        );
        if ($staffCount > 0 || $customerCount > 0) {
            throw HttpException::conflict(
                "{$market['name']} still has {$staffCount} staff and {$customerCount} savers on it. Move them to another market first."
            );
        }
        Database::execute('DELETE FROM markets WHERE id = :id', ['id' => $marketId]);
        Audit::log($actorId, 'market.delete', 'market:' . $marketId, ['name' => $market['name']]);
    }

    private function lock(int $id): array
    {
        $staff = Database::first('SELECT * FROM staff WHERE id = :id AND deleted_at IS NULL FOR UPDATE', ['id' => $id]);
        if ($staff === null) {
            throw HttpException::notFound('That staff member does not exist.');
        }
        return $staff;
    }

    /**
     * Phone and email are unique across every staff row, but StaffRepository::all() hides
     * role 'super_admin' from the Staff screen on purpose (the office's day-to-day list is
     * admins and collectors only). Without this, whoever hit the conflict had no way to see
     * who was holding their phone/email — most often it's their own super admin sign-in,
     * reused by habit while onboarding someone else.
     *
     * @param array{id:int,role:string} $owner
     */
    private function conflictMessage(array $owner, int $actorId, string $field): string
    {
        if ((int) $owner['id'] === $actorId) {
            return "That {$field} is the one you sign in with. Pick a different one for this staff member.";
        }
        if ($owner['role'] === 'super_admin') {
            return "That {$field} already belongs to a super admin account — those don't appear in the Staff list, but it's still taken.";
        }
        return "A staff member already uses that {$field}.";
    }
}
