<?php
declare(strict_types=1);

namespace App\Repository;

use App\Support\Database;

/** Reads groups — the corporate holders behind product 2. */
final class GroupRepository
{
    private const SELECT = "SELECT g.*, m.name AS market, s.full_name AS collector,
            (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id AND gm.left_on IS NULL) AS members,
            (SELECT COALESCE(SUM(a.balance), 0) FROM accounts a
              WHERE a.group_id = g.id AND a.status IN ('active','matured')) AS held,
            (SELECT COUNT(*) FROM accounts a
              WHERE a.group_id = g.id AND a.status IN ('active','matured')) AS accounts
        FROM saving_groups g
        LEFT JOIN markets m ON m.id = g.market_id
        LEFT JOIN staff s ON s.id = g.collector_id";

    /** @param array{status?:string|null,market_id?:int|null,search?:string|null} $filters */
    public function all(array $filters = []): array
    {
        $where = [];
        $params = [];
        if (!empty($filters['status'])) {
            $where[] = 'g.status = :status';
            $params['status'] = $filters['status'];
        }
        if (!empty($filters['market_id'])) {
            $where[] = 'g.market_id = :market_id';
            $params['market_id'] = (int) $filters['market_id'];
        }
        if (!empty($filters['search'])) {
            $where[] = '(g.name LIKE :q OR g.group_code LIKE :q OR g.contact_name LIKE :q)';
            $params['q'] = '%' . $filters['search'] . '%';
        }

        $sql = self::SELECT . ($where === [] ? '' : ' WHERE ' . implode(' AND ', $where)) . ' ORDER BY g.name';
        return array_map([$this, 'shape'], Database::select($sql, $params));
    }

    public function find(int $id): ?array
    {
        $row = Database::first(self::SELECT . ' WHERE g.id = :id', ['id' => $id]);
        if ($row === null) {
            return null;
        }
        $group = $this->shape($row);
        $group['roster']        = $this->members($id);
        $group['accounts_held'] = (new AccountRepository())->all(['group_id' => $id]);
        $group['contributions'] = $this->contributions($id);
        return $group;
    }

    /** The current roster, chair first. */
    public function members(int $groupId): array
    {
        return array_map(static fn ($r) => [
            'customer_id' => (int) $r['customer_id'],
            'code'        => $r['customer_code'],
            'name'        => $r['full_name'],
            'phone'       => $r['phone'],
            'role'        => $r['role'],
            'joined_on'   => $r['joined_on'],
        ], Database::select(
            "SELECT gm.customer_id, gm.role, gm.joined_on, c.customer_code, c.full_name, c.phone
               FROM group_members gm
               JOIN customers c ON c.id = gm.customer_id
              WHERE gm.group_id = :g AND gm.left_on IS NULL
              ORDER BY FIELD(gm.role,'chair','secretary','treasurer','member'), c.full_name",
            ['g' => $groupId]
        ));
    }

    /**
     * What each member has handed in, and what came in with nobody named against it.
     *
     * The group owns the money either way — this only says who brought it. Postings
     * made before the office started naming a payer have customer_id NULL, as do any
     * paid in by the group as a whole, and they are returned under 'unattributed' so
     * the parts always add up to the group's balance.
     *
     * @return array{members:array<int,int>,unattributed:int}
     */
    public function contributions(int $groupId): array
    {
        $rows = Database::select(
            "SELECT customer_id, SUM(amount) AS total
               FROM postings
              WHERE group_id = :g AND status = 'approved'
              GROUP BY customer_id",
            ['g' => $groupId]
        );

        $byMember = [];
        $unattributed = 0;
        foreach ($rows as $row) {
            if ($row['customer_id'] === null) {
                $unattributed = (int) $row['total'];
                continue;
            }
            $byMember[(int) $row['customer_id']] = (int) $row['total'];
        }

        return ['members' => $byMember, 'unattributed' => $unattributed];
    }

    /** @return array<string,int> */
    public function counts(): array
    {
        $counts = ['pending' => 0, 'active' => 0, 'paused' => 0, 'closed' => 0];
        foreach (Database::select('SELECT status, COUNT(*) AS n FROM saving_groups GROUP BY status') as $row) {
            $counts[$row['status']] = (int) $row['n'];
        }
        $counts['total'] = array_sum($counts);
        return $counts;
    }

    private function shape(array $r): array
    {
        return [
            'id'            => (int) $r['id'],
            'code'          => $r['group_code'],
            'name'          => $r['name'],
            'kind'          => $r['kind'],
            'market'        => $r['market'],
            'market_id'     => $r['market_id'] === null ? null : (int) $r['market_id'],
            'contact_name'  => $r['contact_name'],
            'contact_phone' => $r['contact_phone'],
            'collector'     => $r['collector'],
            'collector_id'  => $r['collector_id'] === null ? null : (int) $r['collector_id'],
            'status'        => $r['status'],
            'members'       => (int) $r['members'],
            'accounts'      => (int) $r['accounts'],
            'balance'       => (int) $r['held'],
            'created_at'    => $r['created_at'],
        ];
    }
}
