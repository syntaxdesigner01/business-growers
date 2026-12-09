-- 0001 — baseline: the schema as it stood before the product/account rework.
-- Kept only so migration 0002 has a stated starting point. Never run this on a live
-- database; `database/schema.sql` is the fresh-install path.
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
  staff_code    VARCHAR(20)  NOT NULL UNIQUE,          -- auto-generated, e.g. ZD-S-0007
  full_name     VARCHAR(120) NOT NULL,
  phone         VARCHAR(20)  NOT NULL UNIQUE,
  email         VARCHAR(160) NOT NULL UNIQUE,          -- also the collector sign-in key
  role          ENUM('super_admin','admin','collector') NOT NULL,
  market_id     INT UNSIGNED NULL,                     -- collectors work one market
  daily_target  BIGINT UNSIGNED NOT NULL DEFAULT 0,    -- naira per round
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
  customer_code VARCHAR(20)  NOT NULL UNIQUE,          -- auto-generated, e.g. ZD-C-0142
  full_name     VARCHAR(120) NOT NULL,
  phone         VARCHAR(20)  NOT NULL,
  email         VARCHAR(160) NULL,                     -- optional — savers don't sign in, this is just for notices
  market_id     INT UNSIGNED NOT NULL,
  stall         VARCHAR(40)  NULL,                     -- Stall C14
  trade         VARCHAR(80)  NULL,                     -- pepper seller, tailor …
  collector_id  INT UNSIGNED NULL,
  daily_amount  BIGINT UNSIGNED NOT NULL,              -- agreed daily contribution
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

-- ---------- daily savings ----------

-- A savings cycle is usually 30 contribution days. Close it to pay out, or roll it over into a new cycle.
CREATE TABLE savings_cycles (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id   INT UNSIGNED NOT NULL,
  cycle_no      INT UNSIGNED NOT NULL,
  daily_amount  BIGINT UNSIGNED NOT NULL,
  days_total    TINYINT UNSIGNED NOT NULL DEFAULT 30,
  days_paid     TINYINT UNSIGNED NOT NULL DEFAULT 0,
  balance       BIGINT UNSIGNED NOT NULL DEFAULT 0,
  started_on    DATE NOT NULL,
  status        ENUM('open','closed','rolled_over') NOT NULL DEFAULT 'open',
  closed_at     DATETIME NULL,
  UNIQUE KEY uq_cycle (customer_id, cycle_no),
  CONSTRAINT fk_cycle_customer FOREIGN KEY (customer_id) REFERENCES customers(id)
) ENGINE=InnoDB;

-- Every naira a collector records. Reference format: SAV-YYMMDD-XXXXXXXX
CREATE TABLE postings (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reference     VARCHAR(24)  NOT NULL UNIQUE,
  customer_id   INT UNSIGNED NOT NULL,
  cycle_id      INT UNSIGNED NULL,
  package_sub_id INT UNSIGNED NULL,                    -- set when the money goes to a food package instead
  collector_id  INT UNSIGNED NOT NULL,
  amount        BIGINT UNSIGNED NOT NULL,
  method        ENUM('cash','transfer') NOT NULL DEFAULT 'cash',
  days_covered  TINYINT UNSIGNED NOT NULL DEFAULT 1,   -- paying ahead covers several days
  posted_at     DATETIME NOT NULL,
  synced_at     DATETIME NULL,                         -- collector app works offline; set when it reaches the server
  status        ENUM('pending','approved','reversed') NOT NULL DEFAULT 'pending',
  approved_by   INT UNSIGNED NULL,
  note          VARCHAR(255) NULL,
  KEY idx_postings_day (posted_at),
  KEY idx_postings_collector (collector_id, posted_at),
  CONSTRAINT fk_post_customer  FOREIGN KEY (customer_id)  REFERENCES customers(id),
  CONSTRAINT fk_post_cycle     FOREIGN KEY (cycle_id)     REFERENCES savings_cycles(id),
  CONSTRAINT fk_post_collector FOREIGN KEY (collector_id) REFERENCES staff(id),
  CONSTRAINT fk_post_approved  FOREIGN KEY (approved_by)  REFERENCES staff(id)
) ENGINE=InnoDB;

-- ---------- food packages (separate from daily savings) ----------

CREATE TABLE packages (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,                 -- e.g. "Family Pack"
  daily_amount  BIGINT UNSIGNED NOT NULL,
  days_total    SMALLINT UNSIGNED NOT NULL,            -- target = daily_amount × days_total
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

-- A saver on a package. Missed days do not fail the package; they push expected_finish later.
CREATE TABLE package_subscriptions (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id     INT UNSIGNED NOT NULL,
  package_id      INT UNSIGNED NOT NULL,
  started_on      DATE NOT NULL,
  expected_finish DATE NOT NULL,
  days_paid       SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  balance         BIGINT UNSIGNED NOT NULL DEFAULT 0,
  status          ENUM('saving','ready','delivered','cashed_out') NOT NULL DEFAULT 'saving',
  cash_out_fee    BIGINT UNSIGNED NULL,                -- fee rule still to be agreed with the client
  delivered_at    DATETIME NULL,
  delivered_by    INT UNSIGNED NULL,
  CONSTRAINT fk_sub_customer FOREIGN KEY (customer_id) REFERENCES customers(id),
  CONSTRAINT fk_sub_package  FOREIGN KEY (package_id)  REFERENCES packages(id),
  CONSTRAINT fk_sub_deliver  FOREIGN KEY (delivered_by) REFERENCES staff(id)
) ENGINE=InnoDB;

ALTER TABLE postings
  ADD CONSTRAINT fk_post_package FOREIGN KEY (package_sub_id) REFERENCES package_subscriptions(id);

-- ---------- money going out ----------

CREATE TABLE withdrawals (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reference     VARCHAR(24) NOT NULL UNIQUE,           -- WDR-YYMMDD-XXXXXXXX
  customer_id   INT UNSIGNED NOT NULL,
  cycle_id      INT UNSIGNED NULL,
  amount        BIGINT UNSIGNED NOT NULL,
  fee           BIGINT UNSIGNED NOT NULL DEFAULT 0,
  method        ENUM('cash','transfer') NOT NULL DEFAULT 'cash',
  bank_name     VARCHAR(80) NULL,
  account_no    VARCHAR(20) NULL,
  requested_by  INT UNSIGNED NULL,
  status        ENUM('pending','approved','declined','paid') NOT NULL DEFAULT 'pending',
  decided_by    INT UNSIGNED NULL,
  decided_at    DATETIME NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_wd_customer FOREIGN KEY (customer_id) REFERENCES customers(id),
  CONSTRAINT fk_wd_cycle    FOREIGN KEY (cycle_id)    REFERENCES savings_cycles(id),
  CONSTRAINT fk_wd_req      FOREIGN KEY (requested_by) REFERENCES staff(id),
  CONSTRAINT fk_wd_dec      FOREIGN KEY (decided_by)  REFERENCES staff(id)
) ENGINE=InnoDB;

CREATE TABLE loans (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reference       VARCHAR(24) NOT NULL UNIQUE,         -- LN-YYMMDD-XXXXXXXX
  customer_id     INT UNSIGNED NOT NULL,
  amount          BIGINT UNSIGNED NOT NULL,
  interest_rate   DECIMAL(5,2) NOT NULL DEFAULT 0,     -- percent for the whole term
  term_months     TINYINT UNSIGNED NOT NULL,
  purpose         VARCHAR(255) NULL,
  status          ENUM('draft','pending','approved','declined','active','repaid','defaulted') NOT NULL DEFAULT 'pending',
  balance         BIGINT UNSIGNED NOT NULL DEFAULT 0,
  created_by      INT UNSIGNED NOT NULL,
  decided_by      INT UNSIGNED NULL,
  decided_at      DATETIME NULL,
  disbursed_at    DATETIME NULL,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_loan_customer FOREIGN KEY (customer_id) REFERENCES customers(id),
  CONSTRAINT fk_loan_created  FOREIGN KEY (created_by)  REFERENCES staff(id),
  CONSTRAINT fk_loan_decided  FOREIGN KEY (decided_by)  REFERENCES staff(id)
) ENGINE=InnoDB;

-- KYC captured on the admin "New loan application" form.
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
  units         INT UNSIGNED NOT NULL DEFAULT 1,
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
  action        VARCHAR(60) NOT NULL,                  -- posting.approve, staff.suspend …
  subject       VARCHAR(80) NOT NULL,                  -- 'posting:991'
  details       JSON NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_audit_subject (subject)
) ENGINE=InnoDB;
