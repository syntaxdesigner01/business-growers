<?php
declare(strict_types=1);

namespace App\Service;

use App\Http\HttpException;
use App\Support\Audit;
use App\Support\Database;
use App\Support\Ids;

/**
 * Groups: a set of people who save together as one corporate account.
 *
 * The group is the holder — it gets its own code (ZD-G-0007) and holds accounts exactly
 * as a saver does. The member list is a roster for the record, not a ledger: when a
 * group account matures the co-op raises one payout to the group, and the group settles
 * among itself.
 */
final class GroupService
{
    /**
     * @param array{name:string,kind?:string,market_id?:int|null,contact_name?:string|null,
     *              contact_phone?:string|null,collector_id?:int|null,status?:string} $data
     */
    public function create(array $data, int $actorId): array
    {
        return Database::transaction(function () use ($data, $actorId) {
            $name = trim((string) ($data['name'] ?? ''));
            if ($name === '') {
                throw HttpException::badRequest('Give the group a name.');
            }

            $clash = Database::first('SELECT id FROM saving_groups WHERE name = :n', ['n' => $name]);
            if ($clash !== null) {
                throw HttpException::conflict('There is already a group with that name.');
            }

            $status = $data['status'] ?? 'pending';
            $code = Ids::groupCode();

            $id = Database::insert('saving_groups', [
                'group_code'    => $code,
                'name'          => $name,
                'kind'          => $data['kind'] ?? 'corporate',
                'market_id'     => isset($data['market_id']) ? (int) $data['market_id'] : null,
                'contact_name'  => $data['contact_name'] ?? null,
                'contact_phone' => $data['contact_phone'] ?? null,
                'collector_id'  => isset($data['collector_id']) ? (int) $data['collector_id'] : null,
                'status'        => $status,
                'approved_by'   => $status === 'active' ? $actorId : null,
                'approved_at'   => $status === 'active' ? date('Y-m-d H:i:s') : null,
            ]);

            Audit::log($actorId, 'group.create', 'group:' . $id, ['group_code' => $code, 'name' => $name]);
            return ['id' => $id, 'group_code' => $code];
        });
    }

    /** @param array<string,mixed> $data */
    public function update(int $groupId, array $data, int $actorId): void
    {
        Database::transaction(function () use ($groupId, $data, $actorId) {
            $this->lock($groupId);

            $fields = [];
            foreach (['name', 'kind', 'contact_name', 'contact_phone'] as $key) {
                if (array_key_exists($key, $data)) {
                    $fields[$key] = $data[$key];
                }
            }
            foreach (['market_id', 'collector_id'] as $key) {
                if (array_key_exists($key, $data)) {
                    $fields[$key] = $data[$key] === null || $data[$key] === '' ? null : (int) $data[$key];
                }
            }
            if ($fields === []) {
                return;
            }

            Database::update('saving_groups', $fields, 'id = :id', ['id' => $groupId]);
            Audit::log($actorId, 'group.update', 'group:' . $groupId, array_keys($fields));
        });
    }

    /** Verify a group, pause it, or close it. A group must be active to hold an account. */
    public function setStatus(int $groupId, string $status, int $actorId): void
    {
        if (!in_array($status, ['pending', 'active', 'paused', 'closed'], true)) {
            throw HttpException::badRequest('That is not a status a group can be in.');
        }

        Database::transaction(function () use ($groupId, $status, $actorId) {
            $group = $this->lock($groupId);

            if ($status === 'closed') {
                $open = Database::value(
                    "SELECT 1 FROM accounts WHERE group_id = :g AND status IN ('active','matured') LIMIT 1",
                    ['g' => $groupId]
                );
                if ($open) {
                    throw HttpException::conflict('Close the group\'s accounts before closing the group.');
                }
            }

            Database::update('saving_groups', [
                'status'      => $status,
                'approved_by' => $status === 'active' ? $actorId : $group['approved_by'],
                'approved_at' => $status === 'active' ? date('Y-m-d H:i:s') : $group['approved_at'],
            ], 'id = :id', ['id' => $groupId]);

            Audit::log($actorId, 'group.' . $status, 'group:' . $groupId, ['group_code' => $group['group_code']]);
        });
    }

    /** Add a saver to the roster. A group may have only one chair. */
    public function addMember(int $groupId, int $customerId, string $role, int $actorId): void
    {
        Database::transaction(function () use ($groupId, $customerId, $role, $actorId) {
            $group = $this->lock($groupId);

            if (!in_array($role, ['member', 'chair', 'secretary', 'treasurer'], true)) {
                throw HttpException::badRequest('That is not a role in a group.');
            }

            $customer = Database::first('SELECT full_name, status FROM customers WHERE id = :id', ['id' => $customerId]);
            if ($customer === null) {
                throw HttpException::notFound('That saver does not exist.');
            }
            if ($customer['status'] === 'declined') {
                throw HttpException::badRequest('That saver was declined, so they cannot join a group.');
            }

            $existing = Database::first(
                'SELECT left_on FROM group_members WHERE group_id = :g AND customer_id = :c',
                ['g' => $groupId, 'c' => $customerId]
            );
            if ($existing !== null && $existing['left_on'] === null) {
                throw HttpException::conflict($customer['full_name'] . ' is already in this group.');
            }

            if ($role !== 'member') {
                $taken = Database::first(
                    'SELECT customer_id FROM group_members
                      WHERE group_id = :g AND role = :r AND left_on IS NULL AND customer_id <> :c',
                    ['g' => $groupId, 'r' => $role, 'c' => $customerId]
                );
                if ($taken !== null) {
                    throw HttpException::conflict('This group already has a ' . $role . '.');
                }
            }

            if ($existing !== null) {
                // Re-joining: clear the leaving date rather than writing a second row.
                Database::execute(
                    'UPDATE group_members SET left_on = NULL, role = :r, joined_on = :j, added_by = :a
                      WHERE group_id = :g AND customer_id = :c',
                    ['r' => $role, 'j' => date('Y-m-d'), 'a' => $actorId, 'g' => $groupId, 'c' => $customerId]
                );
            } else {
                Database::insert('group_members', [
                    'group_id'    => $groupId,
                    'customer_id' => $customerId,
                    'role'        => $role,
                    'joined_on'   => date('Y-m-d'),
                    'added_by'    => $actorId,
                ]);
            }

            Audit::log($actorId, 'group.add_member', 'group:' . $groupId, [
                'group_code' => $group['group_code'],
                'customer'   => $customer['full_name'],
                'role'       => $role,
            ]);
        });
    }

    /** Mark a member as having left. The row stays, so the history of who was in reads true. */
    public function removeMember(int $groupId, int $customerId, int $actorId): void
    {
        Database::transaction(function () use ($groupId, $customerId, $actorId) {
            $group = $this->lock($groupId);

            $affected = Database::execute(
                'UPDATE group_members SET left_on = :d
                  WHERE group_id = :g AND customer_id = :c AND left_on IS NULL',
                ['d' => date('Y-m-d'), 'g' => $groupId, 'c' => $customerId]
            );
            if ($affected === 0) {
                throw HttpException::notFound('That saver is not in this group.');
            }

            Audit::log($actorId, 'group.remove_member', 'group:' . $groupId, [
                'group_code' => $group['group_code'],
                'customer'   => $customerId,
            ]);
        });
    }

    /** The current roster, chair first. */
    public function members(int $groupId): array
    {
        return Database::select(
            "SELECT gm.customer_id, gm.role, gm.joined_on,
                    c.customer_code, c.full_name, c.phone
               FROM group_members gm
               JOIN customers c ON c.id = gm.customer_id
              WHERE gm.group_id = :g AND gm.left_on IS NULL
              ORDER BY FIELD(gm.role,'chair','secretary','treasurer','member'), c.full_name",
            ['g' => $groupId]
        );
    }

    public function lock(int $id): array
    {
        $group = Database::first('SELECT * FROM saving_groups WHERE id = :id FOR UPDATE', ['id' => $id]);
        if ($group === null) {
            throw HttpException::notFound('That group does not exist.');
        }
        return $group;
    }
}
