-- 0002 — products, accounts and groups.
--
-- Takes a 0001-baseline database to the shape in database/schema.sql. Removes the
-- 30-day savings cycle, the agreed daily amount and every fee; re-points postings and
-- withdrawals at accounts.
--
-- DESTRUCTIVE. Take a mysqldump first. The old cycle and subscription tables are
-- RENAMED to _archive_*, not dropped, so the backfill can be checked afterwards.
-- Run with database/migrate.php, which wraps this in a transaction-per-statement and
-- records the version.

SET NAMES utf8mb4;
SET time_zone = '+01:00';

-- ---------- 1. catalogue ----------

CREATE TABLE products (
  id            TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code          VARCHAR(40) NOT NULL UNIQUE,
  name          VARCHAR(80) NOT NULL,
  family        ENUM('savings','deposit','credit','items') NOT NULL,
  holder        ENUM('individual','group','both') NOT NULL DEFAULT 'individual',
  requires_term TINYINT(1) NOT NULL DEFAULT 0,
  has_target    TINYINT(1) NOT NULL DEFAULT 0,
  withdraw_at_will TINYINT(1) NOT NULL DEFAULT 0,
  allow_rollover   TINYINT(1) NOT NULL DEFAULT 1,
  blurb         VARCHAR(255) NULL,
  sort_order    TINYINT UNSIGNED NOT NULL DEFAULT 0,
  active        TINYINT(1) NOT NULL DEFAULT 1,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE product_terms (
  id            SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id    TINYINT UNSIGNED NOT NULL,
  term_months   TINYINT UNSIGNED NOT NULL DEFAULT 0,
  rate_pct      DECIMAL(6,3) NOT NULL DEFAULT 0,
  label         VARCHAR(60) NOT NULL,
  sort_order    TINYINT UNSIGNED NOT NULL DEFAULT 0,
  UNIQUE KEY uq_term (product_id, term_months),
  CONSTRAINT fk_term_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT INTO products
  (code, name, family, holder, requires_term, has_target, withdraw_at_will, allow_rollover, sort_order, blurb) VALUES
  ('individual_savings','Individual savings','savings','individual',0,0,1,1,1,'Save any amount, any time. No agreed period, no interest.'),
  ('group_savings',     'Group savings',     'savings','group',     0,0,1,1,2,'A group saves together as one account. Keep it for a period and earn, or withdraw at will.'),
  ('business_goal',     'Business goal',     'credit', 'both',      1,1,0,0,3,'We buy the commodity or property for you; you pay back in instalments.'),
  ('fixed_savings',     'Fixed savings',     'savings','individual',1,0,0,1,4,'Save towards an agreed period: 6 months or 1 year.'),
  ('target_savings',    'Target savings',    'savings','individual',0,1,1,1,5,'Set the amount you are aiming for. No fixed period.'),
  ('fixed_deposit',     'Fixed deposit',     'deposit','both',      1,0,0,1,6,'Put a lump sum down for 6 months or 1 year.'),
  ('micro_credit',      'Micro credit',      'credit', 'both',      1,0,0,0,7,'A loan to a person or a group over an agreed repayment period.'),
  ('food_basket',       'Food basket',       'items',  'individual',0,1,1,0,8,'Save towards a basket of foodstuff and collect the items.');

INSERT INTO product_terms (product_id, term_months, rate_pct, label, sort_order)
SELECT p.id, t.term_months, t.rate_pct, t.label, t.sort_order FROM products p JOIN (
  SELECT 'individual_savings' AS code,  0 AS term_months,  0.000 AS rate_pct, 'At will · no interest'     AS label, 1 AS sort_order UNION ALL
  SELECT 'group_savings',       0,  0.000, 'At will · no interest',     1 UNION ALL
  SELECT 'group_savings',       6,  2.000, '6 months · 2%',             2 UNION ALL
  SELECT 'group_savings',      12,  4.000, '1 year · 4%',               3 UNION ALL
  SELECT 'fixed_savings',       6,  2.000, '6 months · 2%',             1 UNION ALL
  SELECT 'fixed_savings',      12,  4.000, '1 year · 4%',               2 UNION ALL
  SELECT 'target_savings',      0,  4.000, 'Until the target · 4%',     1 UNION ALL
  SELECT 'fixed_deposit',       6,  6.000, '6 months · 6%',             1 UNION ALL
  SELECT 'fixed_deposit',      12, 15.000, '1 year · 15%',              2 UNION ALL
  SELECT 'business_goal',       0, 50.000, 'Instalments · 50%',         1 UNION ALL
  SELECT 'micro_credit',        0,  4.000, 'Agreed period · 4% flat',   1 UNION ALL
  SELECT 'food_basket',         0,  0.000, 'Until the basket is paid',  1
) t ON t.code = p.code;

-- ---------- 2. groups ----------

CREATE TABLE saving_groups (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  group_code    VARCHAR(20)  NOT NULL UNIQUE,
  name          VARCHAR(120) NOT NULL,
  kind          ENUM('corporate','association') NOT NULL DEFAULT 'corporate',
  market_id     INT UNSIGNED NULL,
  contact_name  VARCHAR(120) NULL,
  contact_phone VARCHAR(20)  NULL,
  collector_id  INT UNSIGNED NULL,
  status        ENUM('pending','active','paused','closed') NOT NULL DEFAULT 'pending',
  approved_by   INT UNSIGNED NULL,
  approved_at   DATETIME NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_grp_market    FOREIGN KEY (market_id)    REFERENCES markets(id),
  CONSTRAINT fk_grp_collector FOREIGN KEY (collector_id) REFERENCES staff(id),
  CONSTRAINT fk_grp_approved  FOREIGN KEY (approved_by)  REFERENCES staff(id)
) ENGINE=InnoDB;

-- ---------- 3. accounts ----------

CREATE TABLE accounts (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  account_no    VARCHAR(24) NOT NULL UNIQUE,
  product_id    TINYINT UNSIGNED NOT NULL,
  customer_id   INT UNSIGNED NULL,
  group_id      INT UNSIGNED NULL,
  package_id    INT UNSIGNED NULL,
  term_months   TINYINT UNSIGNED NOT NULL DEFAULT 0,
  rate_pct      DECIMAL(6,3) NOT NULL DEFAULT 0,
  target_amount BIGINT UNSIGNED NULL,
  principal     BIGINT UNSIGNED NOT NULL DEFAULT 0,
  balance       BIGINT UNSIGNED NOT NULL DEFAULT 0,
  interest_paid BIGINT UNSIGNED NOT NULL DEFAULT 0,
  opened_on     DATE NOT NULL,
  matures_on    DATE NULL,
  status        ENUM('pending','active','matured','closed','rolled_over','cancelled') NOT NULL DEFAULT 'active',
  rolled_from_account_id INT UNSIGNED NULL,
  collector_id  INT UNSIGNED NULL,
  note          VARCHAR(255) NULL,
  created_by    INT UNSIGNED NULL,
  closed_at     DATETIME NULL,
  closed_by     INT UNSIGNED NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_acct_customer (customer_id, status),
  KEY idx_acct_group (group_id, status),
  KEY idx_acct_product (product_id, status),
  KEY idx_acct_matures (matures_on),
  CONSTRAINT chk_acct_holder CHECK ((customer_id IS NULL) <> (group_id IS NULL)),
  CONSTRAINT fk_acct_product   FOREIGN KEY (product_id)  REFERENCES products(id),
  CONSTRAINT fk_acct_customer  FOREIGN KEY (customer_id) REFERENCES customers(id),
  CONSTRAINT fk_acct_group     FOREIGN KEY (group_id)    REFERENCES saving_groups(id),
  CONSTRAINT fk_acct_package   FOREIGN KEY (package_id)  REFERENCES packages(id),
  CONSTRAINT fk_acct_collector FOREIGN KEY (collector_id) REFERENCES staff(id),
  CONSTRAINT fk_acct_rolled    FOREIGN KEY (rolled_from_account_id) REFERENCES accounts(id),
  CONSTRAINT fk_acct_created   FOREIGN KEY (created_by)  REFERENCES staff(id),
  CONSTRAINT fk_acct_closed    FOREIGN KEY (closed_by)   REFERENCES staff(id)
) ENGINE=InnoDB;

-- Who is in a group. A roster for the record, not a ledger: a matured group account
-- pays out once, to the group. Members belong to the group, not to each account it
-- holds, so a group with two accounts still has one membership list.
CREATE TABLE group_members (
  group_id      INT UNSIGNED NOT NULL,
  customer_id   INT UNSIGNED NOT NULL,
  role          ENUM('member','chair','secretary','treasurer') NOT NULL DEFAULT 'member',
  joined_on     DATE NOT NULL,
  left_on       DATE NULL,
  added_by      INT UNSIGNED NULL,
  PRIMARY KEY (group_id, customer_id),
  KEY idx_member_customer (customer_id),
  CONSTRAINT fk_gm_group    FOREIGN KEY (group_id)    REFERENCES saving_groups(id) ON DELETE CASCADE,
  CONSTRAINT fk_gm_customer FOREIGN KEY (customer_id) REFERENCES customers(id),
  CONSTRAINT fk_gm_added    FOREIGN KEY (added_by)    REFERENCES staff(id)
) ENGINE=InnoDB;

-- ---------- 4. new columns on the existing money tables ----------

ALTER TABLE postings
  ADD COLUMN account_id INT UNSIGNED NULL AFTER reference,
  ADD COLUMN group_id   INT UNSIGNED NULL AFTER customer_id,
  ADD COLUMN channel ENUM('collector','office','transfer') NOT NULL DEFAULT 'collector' AFTER method,
  MODIFY customer_id INT UNSIGNED NULL;

ALTER TABLE withdrawals
  ADD COLUMN account_id INT UNSIGNED NULL AFTER reference,
  ADD COLUMN group_id   INT UNSIGNED NULL AFTER customer_id,
  ADD COLUMN kind ENUM('maturity','at_will','early','basket_cash_out','group_share') NOT NULL DEFAULT 'at_will' AFTER group_id,
  ADD COLUMN interest_amount BIGINT UNSIGNED NOT NULL DEFAULT 0 AFTER amount,
  ADD COLUMN notice_at    DATETIME NULL AFTER status,
  ADD COLUMN payable_from DATETIME NULL AFTER notice_at,
  MODIFY customer_id INT UNSIGNED NULL;

ALTER TABLE loans
  ADD COLUMN product_id TINYINT UNSIGNED NULL AFTER reference,
  ADD COLUMN group_id   INT UNSIGNED NULL AFTER customer_id,
  ADD COLUMN item_description VARCHAR(255) NULL AFTER purpose,
  ADD COLUMN item_cost BIGINT UNSIGNED NULL AFTER item_description,
  MODIFY customer_id INT UNSIGNED NULL;

-- ---------- 5. backfill ----------
-- Every savings cycle becomes an Individual savings account; the cycle's own id keeps
-- the two in step so postings can be re-pointed without guessing.

INSERT INTO accounts
  (id, account_no, product_id, customer_id, term_months, rate_pct, balance,
   opened_on, matures_on, status, collector_id, note, created_at)
SELECT cy.id,
       CONCAT('ZD-A-', LPAD(cy.id, 4, '0')),
       (SELECT id FROM products WHERE code = 'individual_savings'),
       cy.customer_id, 0, 0, cy.balance, cy.started_on, NULL,
       CASE cy.status WHEN 'open' THEN 'active' WHEN 'closed' THEN 'closed' ELSE 'rolled_over' END,
       c.collector_id,
       CONCAT('Migrated from savings cycle #', cy.cycle_no),
       cy.started_on
  FROM savings_cycles cy
  JOIN customers c ON c.id = cy.customer_id
 ORDER BY cy.id;

-- Food basket subscriptions. Offset the ids well clear of the cycle ids above.
SET @sub_offset = (SELECT COALESCE(MAX(id), 0) + 1000 FROM accounts);

INSERT INTO accounts
  (id, account_no, product_id, customer_id, package_id, term_months, rate_pct,
   target_amount, balance, opened_on, matures_on, status, created_at)
SELECT ps.id + @sub_offset,
       CONCAT('ZD-A-', LPAD(ps.id + @sub_offset, 4, '0')),
       (SELECT id FROM products WHERE code = 'food_basket'),
       ps.customer_id, ps.package_id, 0, 0,
       p.daily_amount * p.days_total, ps.balance, ps.started_on, NULL,
       CASE ps.status WHEN 'saving' THEN 'active' WHEN 'ready' THEN 'matured' ELSE 'closed' END,
       ps.started_on
  FROM package_subscriptions ps
  JOIN packages p ON p.id = ps.package_id
 ORDER BY ps.id;

UPDATE postings    SET account_id = cycle_id                     WHERE cycle_id IS NOT NULL;
UPDATE postings    SET account_id = package_sub_id + @sub_offset WHERE package_sub_id IS NOT NULL;
UPDATE withdrawals SET account_id = cycle_id                     WHERE cycle_id IS NOT NULL;

UPDATE postings SET channel = CASE WHEN method = 'transfer' THEN 'transfer' ELSE 'collector' END;

-- Notice becomes 48 hours, counted from when the request was made.
UPDATE withdrawals
   SET notice_at = created_at,
       payable_from = created_at + INTERVAL 48 HOUR,
       kind = 'at_will'
 WHERE notice_at IS NULL;

UPDATE loans
   SET product_id = (SELECT id FROM products WHERE code = 'micro_credit'),
       interest_rate = 4.00
 WHERE product_id IS NULL;

-- Orphan postings: approval used to create a cycle lazily, so a posting can point at
-- neither a cycle nor a subscription. Give each affected saver one Individual savings
-- account and hang the orphans on it, rather than losing the money.
INSERT INTO accounts
  (account_no, product_id, customer_id, term_months, rate_pct, balance,
   opened_on, status, collector_id, note)
SELECT CONCAT('ZD-A-R', LPAD(c.id, 4, '0')),
       (SELECT id FROM products WHERE code = 'individual_savings'),
       c.id, 0, 0, 0, CURDATE(), 'active', c.collector_id,
       'Opened by migration 0002 for postings that had no cycle'
  FROM customers c
 WHERE EXISTS (SELECT 1 FROM postings p WHERE p.customer_id = c.id AND p.account_id IS NULL);

UPDATE postings p
  JOIN accounts a ON a.customer_id = p.customer_id
                 AND a.note = 'Opened by migration 0002 for postings that had no cycle'
   SET p.account_id = a.id
 WHERE p.account_id IS NULL;

-- Rebuild those balances from the postings that were approved.
UPDATE accounts a
   SET a.balance = (SELECT COALESCE(SUM(p.amount), 0) FROM postings p
                     WHERE p.account_id = a.id AND p.status = 'approved')
 WHERE a.note = 'Opened by migration 0002 for postings that had no cycle';

-- ---------- 6. tighten up and drop the old world ----------

ALTER TABLE postings
  DROP FOREIGN KEY fk_post_cycle,
  DROP FOREIGN KEY fk_post_package;

ALTER TABLE postings
  DROP COLUMN cycle_id,
  DROP COLUMN package_sub_id,
  DROP COLUMN days_covered,
  MODIFY account_id INT UNSIGNED NOT NULL,
  ADD KEY idx_postings_account (account_id, status),
  ADD CONSTRAINT fk_post_account FOREIGN KEY (account_id) REFERENCES accounts(id),
  ADD CONSTRAINT fk_post_group   FOREIGN KEY (group_id)   REFERENCES saving_groups(id);

ALTER TABLE withdrawals
  DROP FOREIGN KEY fk_wd_cycle;

ALTER TABLE withdrawals
  DROP COLUMN cycle_id,
  DROP COLUMN fee,
  ADD KEY idx_wd_account (account_id, status),
  ADD CONSTRAINT fk_wd_account FOREIGN KEY (account_id) REFERENCES accounts(id),
  ADD CONSTRAINT fk_wd_group   FOREIGN KEY (group_id)   REFERENCES saving_groups(id);

ALTER TABLE loans
  MODIFY product_id TINYINT UNSIGNED NOT NULL,
  ADD CONSTRAINT fk_loan_product FOREIGN KEY (product_id) REFERENCES products(id),
  ADD CONSTRAINT fk_loan_group   FOREIGN KEY (group_id)   REFERENCES saving_groups(id),
  ADD CONSTRAINT chk_loan_borrower CHECK ((customer_id IS NULL) <> (group_id IS NULL));

ALTER TABLE customers DROP COLUMN daily_amount;

-- Kept, not dropped, so the backfill can be audited. Drop them by hand once the
-- reconciliation in the README checks out.
RENAME TABLE package_subscriptions TO _archive_package_subscriptions;
RENAME TABLE savings_cycles        TO _archive_savings_cycles;

-- ---------- 7. settings and permissions ----------

DELETE FROM settings WHERE `key` IN
  ('cycle_days','package_cash_out_fee','min_daily_amount','withdrawal_notice_days');

INSERT INTO settings (`key`, `value`) VALUES
  ('withdrawal_notice_hours', '48'),
  ('sms_unit_cost',           '4'),
  ('min_opening_amount',      '0')
ON DUPLICATE KEY UPDATE `value` = VALUES(`value`);

INSERT INTO role_permissions (role, permission, allowed) VALUES
  ('super_admin','manage_products',1), ('admin','manage_products',0), ('collector','manage_products',0),
  ('super_admin','manage_groups',1),   ('admin','manage_groups',1),   ('collector','manage_groups',0),
  ('super_admin','open_accounts',1),   ('admin','open_accounts',1),   ('collector','open_accounts',0)
ON DUPLICATE KEY UPDATE allowed = VALUES(allowed);
