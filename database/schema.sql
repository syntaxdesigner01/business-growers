-- Business Growers Thrift & Credit Co-op — database schema (MySQL 8.4)
-- Loaded automatically by docker compose on the first start (empty db volume).
-- Money is stored in whole naira as BIGINT (no kobo is used in the product).
--
-- This is the FRESH-INSTALL path. An installation that already holds data is brought
-- here by database/migrations/ instead. The two must always agree — see that folder's
-- README.md.
--
-- The spine is products -> accounts -> postings. There is no savings cycle, no agreed
-- daily amount and no fee anywhere: the co-op charges for the SMS alert credit and
-- nothing else.

SET NAMES utf8mb4;
SET time_zone = '+01:00';

-- ---------- places & people ----------

CREATE TABLE markets (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(120) NOT NULL UNIQUE,          -- Balogun Market, Oyingbo Market …
  lga           VARCHAR(120) NULL,
  state         VARCHAR(60)  NOT NULL DEFAULT 'Lagos',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE staff (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  staff_code    VARCHAR(20)  NOT NULL UNIQUE,          -- auto-generated, e.g. BG-S-0007
  full_name     VARCHAR(120) NOT NULL,
  phone         VARCHAR(20)  NOT NULL UNIQUE,
  email         VARCHAR(160) NOT NULL UNIQUE,          -- also the collector sign-in key
  role          ENUM('super_admin','admin','collector') NOT NULL,
  market_id     INT UNSIGNED NULL,                     -- collectors work one market
  daily_target  BIGINT UNSIGNED NOT NULL DEFAULT 0,    -- naira per round (the collector's own target)
  status        ENUM('pending','active','on_leave','suspended') NOT NULL DEFAULT 'pending',
  pin_hash      VARCHAR(255) NULL,                     -- collectors sign in with email + PIN (system-generated)
  password_hash VARCHAR(255) NULL,                     -- admins sign in with email + password
  last_login_at DATETIME NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at    DATETIME NULL,
  CONSTRAINT fk_staff_market FOREIGN KEY (market_id) REFERENCES markets(id)
) ENGINE=InnoDB;

-- One row per staff member, filled in at onboarding. Separate table, same shape as loan_kyc.
CREATE TABLE staff_kyc (
  staff_id           INT UNSIGNED PRIMARY KEY,
  nin                CHAR(11) NULL,
  state_of_origin    VARCHAR(60) NULL,
  lga_of_origin      VARCHAR(120) NULL,
  state_of_residence VARCHAR(60) NULL,
  home_address       VARCHAR(255) NULL,
  photo_path         VARCHAR(255) NULL,
  CONSTRAINT fk_staffkyc_staff FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Admin "forgot password" links and collector two-factor "Send code" resets. The link
-- token is never stored, only its sha256; the OTP and pending PIN are bcrypt hashes.
CREATE TABLE staff_resets (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  staff_id     INT UNSIGNED NOT NULL,
  kind         ENUM('admin_password','collector_pin') NOT NULL,
  token_hash   CHAR(64) NOT NULL,
  otp_hash     VARCHAR(255) NULL,              -- collector_pin only
  pin_hash     VARCHAR(255) NULL,              -- collector_pin only — the pending PIN, not live until confirmed
  attempts     TINYINT UNSIGNED NOT NULL DEFAULT 0,
  expires_at   DATETIME NOT NULL,
  confirmed_at DATETIME NULL,
  created_by   INT UNSIGNED NULL,              -- the admin who triggered it; NULL for self-service
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_reset_token (token_hash),
  CONSTRAINT fk_reset_staff FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE customers (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_code VARCHAR(20)  NOT NULL UNIQUE,          -- auto-generated, e.g. BG-C-0142
  full_name     VARCHAR(120) NOT NULL,
  phone         VARCHAR(20)  NOT NULL,
  email         VARCHAR(160) NULL,                     -- optional — savers don't sign in, this is just for notices
  market_id     INT UNSIGNED NOT NULL,
  stall         VARCHAR(40)  NULL,                     -- Stall C14
  trade         VARCHAR(80)  NULL,                     -- pepper seller, tailor …
  collector_id  INT UNSIGNED NULL,
  status        ENUM('pending','active','paused','closed','declined') NOT NULL DEFAULT 'pending',
  requested_by  INT UNSIGNED NULL,                     -- collector who sent the "new saver" request
  approved_by   INT UNSIGNED NULL,
  approved_at   DATETIME NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_customers_market (market_id),
  KEY idx_customers_collector (collector_id),
  CONSTRAINT fk_cust_market    FOREIGN KEY (market_id)    REFERENCES markets(id),
  CONSTRAINT fk_cust_collector FOREIGN KEY (collector_id) REFERENCES staff(id),
  CONSTRAINT fk_cust_requested FOREIGN KEY (requested_by) REFERENCES staff(id),
  CONSTRAINT fk_cust_approved  FOREIGN KEY (approved_by)  REFERENCES staff(id)
) ENGINE=InnoDB;

-- Full KYC, filled in by the office (not the collector) while reviewing a saver — the
-- collector's add-saver form stays minimal and offline-friendly. Same shape as staff_kyc.
CREATE TABLE customer_kyc (
  customer_id        INT UNSIGNED PRIMARY KEY,
  bvn                CHAR(11) NULL,
  nin                CHAR(11) NULL,
  state_of_origin    VARCHAR(60) NULL,
  lga_of_origin      VARCHAR(120) NULL,
  state_of_residence VARCHAR(60) NULL,
  home_address       VARCHAR(255) NULL,
  photo_path         VARCHAR(255) NULL,
  CONSTRAINT fk_custkyc_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- A group saves together as one corporate account. `groups` is reserved in MySQL 8.
CREATE TABLE saving_groups (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  group_code    VARCHAR(20)  NOT NULL UNIQUE,          -- auto-generated, e.g. BG-G-0007
  name          VARCHAR(120) NOT NULL,
  kind          ENUM('corporate','association') NOT NULL DEFAULT 'corporate',
  market_id     INT UNSIGNED NULL,
  contact_name  VARCHAR(120) NULL,                     -- the chair, usually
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

-- ---------- the product catalogue ----------

-- The eight things a member can hold. Agreed with the client and non-negotiable:
-- the rates below are not editable in the admin UI.
CREATE TABLE products (
  id            TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code          VARCHAR(40) NOT NULL UNIQUE,           -- individual_savings, fixed_deposit …
  name          VARCHAR(80) NOT NULL,
  family        ENUM('savings','deposit','credit','items') NOT NULL,
  holder        ENUM('individual','group','both') NOT NULL DEFAULT 'individual',
  requires_term TINYINT(1) NOT NULL DEFAULT 0,         -- a term must be chosen at opening
  has_target    TINYINT(1) NOT NULL DEFAULT 0,         -- target savings, food basket
  withdraw_at_will TINYINT(1) NOT NULL DEFAULT 0,
  allow_rollover   TINYINT(1) NOT NULL DEFAULT 1,
  blurb         VARCHAR(255) NULL,                     -- the one line the public site shows
  sort_order    TINYINT UNSIGNED NOT NULL DEFAULT 0,
  active        TINYINT(1) NOT NULL DEFAULT 1,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- One row per (product, term). term_months = 0 means "at will / no agreed period".
-- rate_pct is the FLAT rate for the whole term, never an annual rate: a one-year
-- fixed deposit at 15.000 pays 15% of the sum, not 15% a year compounded.
CREATE TABLE product_terms (
  id            SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id    TINYINT UNSIGNED NOT NULL,
  term_months   TINYINT UNSIGNED NOT NULL DEFAULT 0,
  rate_pct      DECIMAL(6,3) NOT NULL DEFAULT 0,
  label         VARCHAR(60) NOT NULL,                  -- "6 months · 2%"
  sort_order    TINYINT UNSIGNED NOT NULL DEFAULT 0,
  UNIQUE KEY uq_term (product_id, term_months),
  CONSTRAINT fk_term_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------- food basket catalogue ----------
-- A basket is held as an `accounts` row (product food_basket); these two tables are
-- only the catalogue — the item list and the price, which no product table can express.

CREATE TABLE packages (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,                 -- e.g. "Family Pack"
  daily_amount  BIGINT UNSIGNED NOT NULL,              -- the suggested daily put-by, not an obligation
  days_total    SMALLINT UNSIGNED NOT NULL,            -- price = daily_amount × days_total
  active        TINYINT(1) NOT NULL DEFAULT 1,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE package_items (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  package_id    INT UNSIGNED NOT NULL,
  item          VARCHAR(120) NOT NULL,                 -- "Rice, 50kg bag"
  quantity      VARCHAR(40)  NOT NULL DEFAULT '1',
  sort_order    SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  CONSTRAINT fk_item_package FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------- accounts: what a saver or a group actually holds ----------

-- One row per subscription to a product. A saver may hold several at once. The rate and
-- term are snapshotted here at opening, so a later change to the catalogue never
-- re-prices a live agreement.
CREATE TABLE accounts (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  account_no    VARCHAR(24) NOT NULL UNIQUE,           -- auto-generated, e.g. BG-A-0142
  product_id    TINYINT UNSIGNED NOT NULL,
  customer_id   INT UNSIGNED NULL,                     -- individual holder …
  group_id      INT UNSIGNED NULL,                     -- … or a group, never both
  package_id    INT UNSIGNED NULL,                     -- food_basket only
  term_months   TINYINT UNSIGNED NOT NULL DEFAULT 0,   -- 0 = at will / no agreed period
  rate_pct      DECIMAL(6,3) NOT NULL DEFAULT 0,       -- flat, for the whole term
  target_amount BIGINT UNSIGNED NULL,                  -- target savings; the basket's price
  principal     BIGINT UNSIGNED NOT NULL DEFAULT 0,    -- fixed deposit: the agreed lump sum
  balance       BIGINT UNSIGNED NOT NULL DEFAULT 0,    -- money in, less money paid out
  interest_paid BIGINT UNSIGNED NOT NULL DEFAULT 0,    -- what we have actually credited
  opened_on     DATE NOT NULL,
  matures_on    DATE NULL,                             -- opened_on + term_months; NULL when at will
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

-- ---------- money coming in ----------

-- Every naira a collector or the office records, against one account.
-- Reference format: SAV-YYMMDD-XXXXXXXX, generated on the device so a re-sent
-- offline batch is safe to replay.
-- There is no days_covered: a posting is an amount on a date. Paying five days at
-- once is one posting; a backdated posting just carries an earlier posted_at.
CREATE TABLE postings (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reference     VARCHAR(24)  NOT NULL UNIQUE,
  account_id    INT UNSIGNED NOT NULL,
  customer_id   INT UNSIGNED NULL,                     -- NULL on a corporate posting
  group_id      INT UNSIGNED NULL,
  collector_id  INT UNSIGNED NOT NULL,
  amount        BIGINT UNSIGNED NOT NULL,
  method        ENUM('cash','transfer') NOT NULL DEFAULT 'cash',
  channel       ENUM('collector','office','transfer') NOT NULL DEFAULT 'collector',
  posted_at     DATETIME NOT NULL,
  synced_at     DATETIME NULL,                         -- collector app works offline; set when it reaches the server
  status        ENUM('pending','approved','reversed') NOT NULL DEFAULT 'pending',
  approved_by   INT UNSIGNED NULL,
  note          VARCHAR(255) NULL,
  KEY idx_postings_day (posted_at),
  KEY idx_postings_collector (collector_id, posted_at),
  KEY idx_postings_account (account_id, status),
  -- who brought a group's money in: GroupRepository::contributions()
  KEY idx_postings_group_member (group_id, customer_id, status),
  CONSTRAINT fk_post_account   FOREIGN KEY (account_id)   REFERENCES accounts(id),
  CONSTRAINT fk_post_customer  FOREIGN KEY (customer_id)  REFERENCES customers(id),
  CONSTRAINT fk_post_group     FOREIGN KEY (group_id)     REFERENCES saving_groups(id),
  CONSTRAINT fk_post_collector FOREIGN KEY (collector_id) REFERENCES staff(id),
  CONSTRAINT fk_post_approved  FOREIGN KEY (approved_by)  REFERENCES staff(id)
) ENGINE=InnoDB;

-- ---------- money going out ----------

-- A payout. There is no fee column and there never will be: the saver collects the
-- balance plus whatever interest the product earned. Notice is 48 hours from the
-- moment the saver asks — payable_from is when `pay` unlocks.
CREATE TABLE withdrawals (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reference     VARCHAR(24) NOT NULL UNIQUE,           -- WDR-YYMMDD-XXXXXXXX
  account_id    INT UNSIGNED NULL,
  customer_id   INT UNSIGNED NULL,
  group_id      INT UNSIGNED NULL,
  kind          ENUM('maturity','at_will','early','basket_cash_out','group_share') NOT NULL DEFAULT 'at_will',
  amount        BIGINT UNSIGNED NOT NULL,              -- the balance being paid out
  interest_amount BIGINT UNSIGNED NOT NULL DEFAULT 0,  -- 0 on an early exit
  method        ENUM('cash','transfer') NOT NULL DEFAULT 'cash',
  bank_name     VARCHAR(80) NULL,
  account_no    VARCHAR(20) NULL,
  requested_by  INT UNSIGNED NULL,
  status        ENUM('pending','approved','declined','paid') NOT NULL DEFAULT 'pending',
  notice_at     DATETIME NULL,                         -- when the saver gave notice
  payable_from  DATETIME NULL,                         -- notice_at + settings.withdrawal_notice_hours
  decided_by    INT UNSIGNED NULL,
  decided_at    DATETIME NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_wd_account (account_id, status),
  CONSTRAINT fk_wd_account  FOREIGN KEY (account_id)  REFERENCES accounts(id),
  CONSTRAINT fk_wd_customer FOREIGN KEY (customer_id) REFERENCES customers(id),
  CONSTRAINT fk_wd_group    FOREIGN KEY (group_id)    REFERENCES saving_groups(id),
  CONSTRAINT fk_wd_req      FOREIGN KEY (requested_by) REFERENCES staff(id),
  CONSTRAINT fk_wd_dec      FOREIGN KEY (decided_by)  REFERENCES staff(id)
) ENGINE=InnoDB;

-- Credit: micro credit (4% flat) and business goal (50%, where the co-op buys the
-- commodity). The rate comes from the product, never from whoever fills the form.
CREATE TABLE loans (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reference       VARCHAR(24) NOT NULL UNIQUE,         -- LN-YYMMDD-XXXXXXXX
  product_id      TINYINT UNSIGNED NOT NULL,
  customer_id     INT UNSIGNED NULL,                   -- a saver …
  group_id        INT UNSIGNED NULL,                   -- … or a group, never both
  amount          BIGINT UNSIGNED NOT NULL,
  interest_rate   DECIMAL(5,2) NOT NULL DEFAULT 0,     -- flat percent for the whole term, copied from the product
  term_months     TINYINT UNSIGNED NOT NULL,
  purpose         VARCHAR(255) NULL,
  item_description VARCHAR(255) NULL,                  -- business goal: the commodity we buy
  item_cost       BIGINT UNSIGNED NULL,
  status          ENUM('draft','pending','approved','declined','active','repaid','defaulted') NOT NULL DEFAULT 'pending',
  balance         BIGINT UNSIGNED NOT NULL DEFAULT 0,
  created_by      INT UNSIGNED NOT NULL,
  decided_by      INT UNSIGNED NULL,
  decided_at      DATETIME NULL,
  disbursed_at    DATETIME NULL,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_loan_borrower CHECK ((customer_id IS NULL) <> (group_id IS NULL)),
  CONSTRAINT fk_loan_product  FOREIGN KEY (product_id)  REFERENCES products(id),
  CONSTRAINT fk_loan_customer FOREIGN KEY (customer_id) REFERENCES customers(id),
  CONSTRAINT fk_loan_group    FOREIGN KEY (group_id)    REFERENCES saving_groups(id),
  CONSTRAINT fk_loan_created  FOREIGN KEY (created_by)  REFERENCES staff(id),
  CONSTRAINT fk_loan_decided  FOREIGN KEY (decided_by)  REFERENCES staff(id)
) ENGINE=InnoDB;

-- KYC captured on the admin "New loan application" form. For a group loan this is the
-- chair's.
CREATE TABLE loan_kyc (
  loan_id           INT UNSIGNED PRIMARY KEY,
  date_of_birth     DATE NULL,
  gender            ENUM('female','male') NULL,
  home_address      VARCHAR(255) NULL,
  state_of_residence VARCHAR(60) NULL,
  next_of_kin_name  VARCHAR(120) NULL,
  next_of_kin_phone VARCHAR(20) NULL,
  id_type           ENUM('nin','voters_card','drivers_licence','passport') NULL,
  id_number         VARCHAR(40) NULL,
  bvn               CHAR(11) NULL,
  business_name     VARCHAR(120) NULL,
  business_address  VARCHAR(255) NULL,
  monthly_income    BIGINT UNSIGNED NULL,
  guarantor_name    VARCHAR(120) NULL,
  guarantor_phone   VARCHAR(20) NULL,
  guarantor_address VARCHAR(255) NULL,
  guarantor_relation VARCHAR(60) NULL,
  consent_given     TINYINT(1) NOT NULL DEFAULT 0,
  consent_at        DATETIME NULL,
  CONSTRAINT fk_kyc_loan FOREIGN KEY (loan_id) REFERENCES loans(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE loan_repayments (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  loan_id       INT UNSIGNED NOT NULL,
  amount        BIGINT UNSIGNED NOT NULL,
  collector_id  INT UNSIGNED NULL,
  paid_at       DATETIME NOT NULL,
  CONSTRAINT fk_rep_loan FOREIGN KEY (loan_id) REFERENCES loans(id),
  CONSTRAINT fk_rep_collector FOREIGN KEY (collector_id) REFERENCES staff(id)
) ENGINE=InnoDB;

-- ---------- collectors handing cash in ----------

CREATE TABLE remittances (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reference     VARCHAR(24) NOT NULL UNIQUE,           -- REM-YYMMDD-XXXXXXXX
  collector_id  INT UNSIGNED NOT NULL,
  market_id     INT UNSIGNED NOT NULL,
  round_date    DATE NOT NULL,
  expected      BIGINT UNSIGNED NOT NULL,              -- total posted in the round
  handed_in     BIGINT UNSIGNED NOT NULL,
  method        ENUM('cash','transfer') NOT NULL DEFAULT 'cash',
  status        ENUM('pending','confirmed','short','disputed') NOT NULL DEFAULT 'pending',
  confirmed_by  INT UNSIGNED NULL,
  confirmed_at  DATETIME NULL,
  note          VARCHAR(255) NULL,
  UNIQUE KEY uq_rem_round (collector_id, round_date),
  CONSTRAINT fk_rem_collector FOREIGN KEY (collector_id) REFERENCES staff(id),
  CONSTRAINT fk_rem_market    FOREIGN KEY (market_id)    REFERENCES markets(id),
  CONSTRAINT fk_rem_confirmed FOREIGN KEY (confirmed_by) REFERENCES staff(id)
) ENGINE=InnoDB;

-- ---------- communication & settings ----------

CREATE TABLE messages (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  channel       ENUM('sms','whatsapp','in_app') NOT NULL DEFAULT 'sms',
  audience      VARCHAR(80) NOT NULL,                  -- 'customer:142', 'market:3', 'all_savers' …
  body          TEXT NOT NULL,
  sent_by       INT UNSIGNED NULL,
  status        ENUM('queued','sent','delivered','failed') NOT NULL DEFAULT 'queued',
  units         INT UNSIGNED NOT NULL DEFAULT 1,       -- SMS credit is the one thing the co-op charges for
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_msg_sender FOREIGN KEY (sent_by) REFERENCES staff(id)
) ENGINE=InnoDB;

CREATE TABLE role_permissions (
  role          ENUM('super_admin','admin','collector') NOT NULL,
  permission    VARCHAR(60) NOT NULL,                  -- approve_withdrawals, manage_staff …
  allowed       TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (role, permission)
) ENGINE=InnoDB;

CREATE TABLE settings (
  `key`         VARCHAR(80) PRIMARY KEY,
  `value`       TEXT NOT NULL,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE audit_log (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  staff_id      INT UNSIGNED NULL,
  action        VARCHAR(60) NOT NULL,                  -- posting.approve, account.close …
  subject       VARCHAR(80) NOT NULL,                  -- 'posting:991'
  details       JSON NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_audit_subject (subject)
) ENGINE=InnoDB;

-- Which migrations this database already has. A fresh install from this file is
-- already at 0002, so database/migrate.php has nothing to do.
CREATE TABLE schema_migrations (
  version       VARCHAR(80) PRIMARY KEY,
  applied_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO schema_migrations (version) VALUES ('0001_baseline'), ('0002_products_accounts');

-- ---------- reference data: the product catalogue ----------
-- Not demo data. These eight products and their rates are the agreement with the
-- client and every install needs them; database/seed.sql only adds demo people.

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

-- rate_pct is flat for the whole term. term_months = 0 is "at will / no agreed period";
-- micro_credit and business_goal carry one row because the rate is flat whatever the
-- term, and the term itself lives on the loan.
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
