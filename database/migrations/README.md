# Migrations

Two paths into the same shape, and they must always agree:

| Path | File | When |
|---|---|---|
| Fresh install | `database/schema.sql` | An empty database — what `docker compose up` runs on a new volume. It already stamps every migration as applied. |
| Upgrade | `database/migrations/*.sql` | A database that already holds data. Applied by `database/migrate.php`. |

If you change one, change the other.

## Running them

```bash
docker compose exec app php database/migrate.php --status   # list, change nothing
docker compose exec app php database/migrate.php            # apply what is pending
```

MySQL does not roll DDL back. **Take a dump first:**

```bash
docker compose exec -T db mysqldump -uzion -psecret zion_delight > backup-$(date +%F).sql
```

If a migration fails it stops at the statement that broke and names it; the database is
then half-migrated and the dump is how you get back.

## The migrations

### `0001_baseline.sql`
The schema as it stood before the product/account rework. It exists only so `0002` has a
stated starting point — never run it against a live database.

`migrate.php` knows this: on a database that already has the baseline's tables but no
migration history (which is every installation built from the old `schema.sql`), it
**stamps** `0001_baseline` as applied rather than executing it, and says so. Only `0002`
actually runs.

### `0002_products_accounts.sql`
Replaces the ajo model with the client's eight products.

- **Adds** `products`, `product_terms`, `saving_groups`, `accounts`, `account_members`.
- **Re-points** `postings` and `withdrawals` at `accounts`.
- **Removes** `savings_cycles`, `package_subscriptions`, `customers.daily_amount`,
  `postings.days_covered`, `withdrawals.fee`, and the `cycle_days`,
  `min_daily_amount`, `package_cash_out_fee` and `withdrawal_notice_days` settings.
- **Sets** withdrawal notice to 48 hours and adds `sms_unit_cost` — the only thing the
  co-op charges for.

`savings_cycles` and `package_subscriptions` are **renamed** to `_archive_*` rather than
dropped, so the backfill can be checked. Drop them by hand once the reconciliation below
comes out clean.

## Reconciling 0002

Run all three. Every one must come back as stated, or restore the dump.

```sql
-- 1. No posting lost its home. Must be 0.
SELECT COUNT(*) AS orphans FROM postings WHERE account_id IS NULL;

-- 2. The money still adds up. The two sums must match.
SELECT
  (SELECT COALESCE(SUM(balance),0) FROM accounts)                       AS now_held,
  (SELECT COALESCE(SUM(balance),0) FROM _archive_savings_cycles)
+ (SELECT COALESCE(SUM(balance),0) FROM _archive_package_subscriptions) AS was_held;

-- 3. Every old cycle and subscription became an account. Both differences must be 0.
SELECT
  (SELECT COUNT(*) FROM _archive_savings_cycles)
    - (SELECT COUNT(*) FROM accounts WHERE note LIKE 'Migrated from savings cycle%') AS cycles_missing,
  (SELECT COUNT(*) FROM _archive_package_subscriptions)
    - (SELECT COUNT(*) FROM accounts WHERE package_id IS NOT NULL)                   AS baskets_missing;
```

Query 2 can legitimately come out **higher** than the old total if orphan postings were
recovered — migration 0002 opens an Individual savings account for any saver whose
postings pointed at no cycle (approval used to create cycles lazily) and rebuilds that
balance from their approved postings. If `now_held` exceeds `was_held`, the difference
should equal:

```sql
SELECT COALESCE(SUM(balance),0) AS recovered FROM accounts
 WHERE note = 'Opened by migration 0002 for postings that had no cycle';
```

## Adding a migration

Number it in sequence (`0003_…`), make it idempotent where you can, and mirror the end
state into `database/schema.sql` in the same commit.
