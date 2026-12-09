-- Starter data that matches the names shown in the designs, plus enough history for the
-- charts and tables to have something real to draw.
--
-- Demo sign-ins (change these before anything goes live):
--   super admin  superadmin@businessgrowers.local / super12345
--   admin        admin@businessgrowers.local      / admin12345
--   collectors   their phone number           / PIN 1234

SET NAMES utf8mb4;
SET time_zone = '+01:00';

-- ---------- places & people ----------

INSERT INTO markets (name, lga) VALUES
  ('Balogun Market',  'Lagos Island'),
  ('Oyingbo Market',  'Lagos Mainland'),
  ('Mile 12 Market',  'Kosofe'),
  ('Ojuwoye Market',  'Mushin'),
  ('Ladipo Market',   'Mushin'),
  ('Idumota Market',  'Lagos Island');

INSERT INTO staff (staff_code, full_name, phone, email, role, market_id, daily_target, status, password_hash, pin_hash) VALUES
  ('BG-S-0001', 'Admin Super',        '08030000001', 'superadmin@businessgrowers.local', 'super_admin', NULL, 0,      'active',
     '$2y$12$eNf4LTGqR86CwrlP9V0YAOKEsWPJ/UoNLElNnTCRW1x/5v7KRCKv6', NULL),
  ('BG-S-0002', 'Oluwaseun Adeyemi',  '08030000002', 'admin@businessgrowers.local',      'admin',       NULL, 0,      'active',
     '$2y$12$Oe/6lza7D3RiY1FWGD5NsutbUYWbLt2tEh/cKpo9zxbUKbr3cXW2O', NULL),
  ('BG-S-0003', 'Ifunanya Q. Ezieke', '08030000003', 'ifunanya@businessgrowers.local', 'collector', 1, 110000, 'active',
     NULL, '$2y$12$VPY.pY3ksrxCgTmuImLwuOBCEGyZr6rHXLTM4UjHFjF2FAm40IB2u'),
  ('BG-S-0004', 'NiceZ Brad',         '08030000004', 'nicez@businessgrowers.local', 'collector', 2, 80000,  'active',
     NULL, '$2y$12$VPY.pY3ksrxCgTmuImLwuOBCEGyZr6rHXLTM4UjHFjF2FAm40IB2u'),
  ('BG-S-0005', 'Tunde Adewale',      '08030000005', 'tunde@businessgrowers.local', 'collector', 3, 90000,  'active',
     NULL, '$2y$12$VPY.pY3ksrxCgTmuImLwuOBCEGyZr6rHXLTM4UjHFjF2FAm40IB2u'),
  ('BG-S-0006', 'Chioma Okafor',      '08030000006', 'chioma@businessgrowers.local', 'collector', 4, 60000,  'active',
     NULL, '$2y$12$VPY.pY3ksrxCgTmuImLwuOBCEGyZr6rHXLTM4UjHFjF2FAm40IB2u'),
  ('BG-S-0007', 'Musa Bello',         '08030000007', 'musa@businessgrowers.local', 'collector', 5, 75000,  'on_leave',
     NULL, '$2y$12$VPY.pY3ksrxCgTmuImLwuOBCEGyZr6rHXLTM4UjHFjF2FAm40IB2u'),
  ('BG-S-0008', 'Kemi Nnamdi',        '08030000008', 'kemi@businessgrowers.local',       'admin',       NULL, 0,      'on_leave',
     '$2y$12$Oe/6lza7D3RiY1FWGD5NsutbUYWbLt2tEh/cKpo9zxbUKbr3cXW2O', NULL);

-- Savers. The last two came in from collectors and still need verifying.
-- There is no agreed daily amount any more: what a saver holds is an account, below.
INSERT INTO customers (customer_code, full_name, phone, market_id, stall, trade, collector_id, status, requested_by, approved_by, approved_at, created_at) VALUES
  ('BG-C-0124', 'Hauwa Yusuf',     '08026660124', 4, 'Stall D02', 'Grains',     6, 'paused', NULL, 1, NOW() - INTERVAL 11 MONTH, NOW() - INTERVAL 11 MONTH),
  ('BG-C-0139', 'Sade Olatunji',   '08035550139', 3, 'Stall A19', 'Foodstuff',  5, 'active', NULL, 1, NOW() - INTERVAL 9 MONTH,  NOW() - INTERVAL 9 MONTH),
  ('BG-C-0142', 'Grace Nwankwo',   '08061110142', 1, 'Stall C14', 'Provisions', 3, 'active', NULL, 1, NOW() - INTERVAL 8 MONTH,  NOW() - INTERVAL 8 MONTH),
  ('BG-C-0143', 'Funmi Olaniyan',  '08061110143', 1, 'Stall C03', 'Pepper',     3, 'active', NULL, 1, NOW() - INTERVAL 6 MONTH,  NOW() - INTERVAL 6 MONTH),
  ('BG-C-0144', 'Ngozi Okafor',    '08061110144', 1, 'Stall B12', 'Fabrics',    3, 'active', NULL, 1, NOW() - INTERVAL 5 MONTH,  NOW() - INTERVAL 5 MONTH),
  ('BG-C-0145', 'Rukayat Lawal',   '08061110145', 1, 'Stall C21', 'Foodstuff',  3, 'active', NULL, 1, NOW() - INTERVAL 5 MONTH,  NOW() - INTERVAL 5 MONTH),
  ('BG-C-0146', 'Adaeze Okonkwo',  '08061110146', 2, 'Stall A07', 'Tomatoes',   4, 'active', NULL, 1, NOW() - INTERVAL 4 MONTH,  NOW() - INTERVAL 4 MONTH),
  ('BG-C-0151', 'Bisi Adeyemi',    '07062220151', 3, 'Stall B04', 'Yam',        5, 'active', NULL, 1, NOW() - INTERVAL 4 MONTH,  NOW() - INTERVAL 4 MONTH),
  ('BG-C-0158', 'Tolu Fashola',    '08141110158', 1, 'Stall A31', 'Beans',      3, 'active', NULL, 1, NOW() - INTERVAL 3 MONTH,  NOW() - INTERVAL 3 MONTH),
  ('BG-C-0163', 'Chika Obi',       '09057770163', 5, 'Stall C09', 'Spare parts',7, 'active', NULL, 1, NOW() - INTERVAL 3 MONTH,  NOW() - INTERVAL 3 MONTH),
  ('BG-C-0171', 'Folake Ogunleye', '08143330171', 1, 'Stall B22', 'Vegetables', 3, 'active', NULL, 1, NOW() - INTERVAL 2 MONTH,  NOW() - INTERVAL 2 MONTH),
  ('BG-C-0172', 'Kelechi Eze',     '08161110172', 2, 'Stall A02', 'Fish',       4, 'pending', 4, NULL, NULL, NOW() - INTERVAL 2 DAY),
  ('BG-C-0173', 'Emeka Ibe',       '09051110173', 5, 'Stall D11', 'Tyres',      7, 'pending', 7, NULL, NULL, NOW() - INTERVAL 1 DAY);

-- ---------- a group that saves together ----------
-- Product 2 is held by the group, not by any one member. The roster is for the record:
-- when the account matures the co-op pays the group once.

INSERT INTO saving_groups (group_code, name, kind, market_id, contact_name, contact_phone, collector_id, status, approved_by, approved_at, created_at) VALUES
  ('BG-G-0001', 'Balogun Fabric Sellers', 'corporate', 1, 'Ngozi Okafor', '08061110144', 3, 'active', 1, NOW() - INTERVAL 7 MONTH, NOW() - INTERVAL 7 MONTH),
  ('BG-G-0002', 'Mile 12 Yam Union',      'corporate', 3, 'Bisi Adeyemi', '07062220151', 5, 'pending', NULL, NULL, NOW() - INTERVAL 4 DAY);

INSERT INTO group_members (group_id, customer_id, role, joined_on, added_by)
SELECT 1, c.id, m.role, CURDATE() - INTERVAL 7 MONTH, 1
FROM (
  SELECT 'BG-C-0144' AS code, 'chair'     AS role UNION ALL
  SELECT 'BG-C-0142',          'secretary'          UNION ALL
  SELECT 'BG-C-0145',          'treasurer'          UNION ALL
  SELECT 'BG-C-0143',          'member'             UNION ALL
  SELECT 'BG-C-0158',          'member'
) m JOIN customers c ON c.customer_code = m.code;

-- ---------- what people hold ----------
-- A saver can hold several accounts at once. Rates and terms are snapshotted from the
-- catalogue the day the account opens.

-- 1. Individual savings — everyone who is active or paused. No term, no interest.
INSERT INTO accounts (account_no, product_id, customer_id, term_months, rate_pct, balance, opened_on, matures_on, status, collector_id)
SELECT CONCAT('BG-A-', LPAD(ROW_NUMBER() OVER (ORDER BY c.id), 4, '0')),
       (SELECT id FROM products WHERE code = 'individual_savings'),
       c.id, 0, 0, 0, DATE(c.created_at), NULL, 'active', c.collector_id
FROM customers c WHERE c.status IN ('active', 'paused');

-- 2. The rest of the products, so every screen has something to show.
INSERT INTO accounts (account_no, product_id, customer_id, term_months, rate_pct, target_amount, principal, balance, opened_on, matures_on, status, collector_id)
SELECT CONCAT('BG-A-', LPAD(100 + ROW_NUMBER() OVER (ORDER BY a.code), 4, '0')),
       p.id, c.id, a.term, pt.rate_pct, a.target, a.principal, 0,
       CURDATE() - INTERVAL a.opened_days DAY,
       IF(a.term = 0, NULL, CURDATE() - INTERVAL a.opened_days DAY + INTERVAL a.term MONTH),
       'active', c.collector_id
FROM (
  -- code,        product,          term, opened_days, target,  principal
  SELECT 'BG-C-0142' AS code, 'fixed_deposit'  AS product, 12 AS term, 340 AS opened_days, NULL AS target, 1200000 AS principal UNION ALL
  SELECT 'BG-C-0146',          'fixed_savings',            6,          155,                NULL,           0                   UNION ALL
  SELECT 'BG-C-0151',          'fixed_savings',            12,         200,                NULL,           0                   UNION ALL
  SELECT 'BG-C-0139',          'target_savings',           0,          120,                300000,         0                   UNION ALL
  SELECT 'BG-C-0145',          'target_savings',           0,          60,                 250000,         0                   UNION ALL
  SELECT 'BG-C-0158',          'fixed_deposit',            6,          160,                NULL,           500000
) a
JOIN customers c ON c.customer_code = a.code
JOIN products p ON p.code = a.product
JOIN product_terms pt ON pt.product_id = p.id AND pt.term_months = a.term;

-- 3. The group's own account — one year at 4%, maturing shortly.
INSERT INTO accounts (account_no, product_id, group_id, term_months, rate_pct, balance, opened_on, matures_on, status, collector_id)
SELECT 'BG-A-0200', p.id, 1, 12, pt.rate_pct, 0,
       CURDATE() - INTERVAL 350 DAY, CURDATE() - INTERVAL 350 DAY + INTERVAL 12 MONTH, 'active', 3
FROM products p JOIN product_terms pt ON pt.product_id = p.id AND pt.term_months = 12
WHERE p.code = 'group_savings';

-- ---------- food basket catalogue ----------

INSERT INTO packages (name, daily_amount, days_total) VALUES
  ('₦400 package', 400, 180),
  ('₦500 package', 500, 365),
  ('₦600 package', 600, 180);

INSERT INTO package_items (package_id, item, quantity, sort_order) VALUES
  (1, '10kg of rice', '1', 1), (1, 'Spaghetti', '½ carton', 2), (1, 'Vegetable oil', '3 litres', 3),
  (1, 'Palm oil', '2 litres', 4), (1, 'Milo', '400g tin', 5), (1, 'Milk', '320g tin', 6),
  (1, 'Sugar', '1 carton', 7), (1, 'Maggi (Knorr/Star)', '1 packet', 8),
  (1, 'Viva detergent 170g', '1 roll', 9), (1, 'Matches', '1 box', 10), (1, 'Tomato paste', '5 rolls', 11),

  (2, 'Rice', '1 bag', 1), (2, 'Vegetable oil', '5 litres', 2), (2, 'Palm oil', '3 litres', 3),
  (2, 'Spaghetti', '1 carton', 4), (2, 'Milo', '800g', 5), (2, 'Milk', '700g', 6),
  (2, 'Sugar', '1 packet', 7), (2, 'Tomato flat', '1 carton', 8), (2, 'Semovita', '5kg', 9),
  (2, 'Maggi (Knorr/Star)', '2 packets', 10), (2, 'Golden Morn', '900g', 11),
  (2, 'Washing detergent', '2kg', 12), (2, 'Indomie (super pack)', '1 carton', 13),

  (3, 'Rice', '½ bag', 1), (3, 'Vegetable oil', '4 litres', 2), (3, 'Palm oil', '3 litres', 3),
  (3, 'Milo 700g', '1 tin', 4), (3, 'Milk 700g', '1 tin', 5), (3, 'Sugar', '1 packet', 6),
  (3, 'Spaghetti', '1 carton', 7), (3, 'Washing detergent', '1kg', 8),
  (3, 'Maggi (Star/Knorr)', '1 packet', 9), (3, 'Tomato rolls', '1 carton', 10), (3, 'Matches', '2 boxes', 11);

-- 4. Savers saving towards a basket. The basket's price is the target; there is no
-- finish date, because missing a day is not being late.
INSERT INTO accounts (account_no, product_id, customer_id, package_id, term_months, rate_pct, target_amount, balance, opened_on, status, collector_id)
SELECT CONCAT('BG-A-', LPAD(300 + ROW_NUMBER() OVER (ORDER BY s.code), 4, '0')),
       (SELECT id FROM products WHERE code = 'food_basket'),
       c.id, p.id, 0, 0,
       p.daily_amount * p.days_total,
       0,
       CURDATE() - INTERVAL s.started DAY,
       'active', c.collector_id
FROM (
  SELECT 'BG-C-0142' AS code, 2 AS package_id, 120 AS started, 94  AS days_paid UNION ALL
  SELECT 'BG-C-0146',          1,              200,            180            UNION ALL
  SELECT 'BG-C-0151',          3,              140,            121            UNION ALL
  SELECT 'BG-C-0139',          1,              30,             26             UNION ALL
  SELECT 'BG-C-0171',          3,              50,             42             UNION ALL
  SELECT 'BG-C-0163',          3,              190,            180
) s
JOIN customers c ON c.customer_code = s.code
JOIN packages p ON p.id = s.package_id;

-- ---------- two months of collections ----------
-- Market days are Monday to Saturday, and savers pay what they like: roughly one in
-- eight skips any given day, and the amounts vary. Nobody is behind — there is nothing
-- to be behind on.

-- Everyday savings, into each saver's individual savings account.
INSERT INTO postings (reference, account_id, customer_id, collector_id, amount, method, channel, posted_at, synced_at, status, approved_by)
WITH RECURSIVE days (day) AS (
  SELECT CURDATE() - INTERVAL 59 DAY
  UNION ALL
  SELECT day + INTERVAL 1 DAY FROM days WHERE day < CURDATE()
)
SELECT
  CONCAT('SAV-', DATE_FORMAT(d.day, '%y%m%d'), '-', UPPER(SUBSTRING(MD5(CONCAT(a.id, d.day, RAND())), 1, 8))),
  a.id,
  c.id,
  c.collector_id,
  -- A round amount of the saver's own choosing, different most days.
  ELT(1 + FLOOR(RAND() * 6), 200, 500, 500, 1000, 2000, 5000),
  IF(RAND() < 0.12, 'transfer', 'cash'),
  IF(RAND() < 0.12, 'transfer', 'collector'),
  TIMESTAMP(d.day, SEC_TO_TIME(FLOOR(28800 + RAND() * 21600))),
  TIMESTAMP(d.day, SEC_TO_TIME(FLOOR(28800 + RAND() * 21600))),
  -- Yesterday's and today's postings are still waiting for the office to approve them.
  IF(d.day >= CURDATE() - INTERVAL 1 DAY, 'pending', 'approved'),
  IF(d.day >= CURDATE() - INTERVAL 1 DAY, NULL, 2)
FROM days d
JOIN customers c ON c.status = 'active' AND c.collector_id IS NOT NULL AND DATE(c.created_at) <= d.day
JOIN accounts a ON a.customer_id = c.id AND a.product_id = (SELECT id FROM products WHERE code = 'individual_savings')
WHERE DAYOFWEEK(d.day) <> 1
  AND RAND() < 0.88;

-- Basket savings. The same saver often pays several days at once, which is one posting.
INSERT INTO postings (reference, account_id, customer_id, collector_id, amount, method, channel, posted_at, synced_at, status, approved_by)
WITH RECURSIVE weeks (n) AS (
  SELECT 0 UNION ALL SELECT n + 1 FROM weeks WHERE n < 25
)
SELECT
  CONCAT('SAV-', DATE_FORMAT(CURDATE() - INTERVAL w.n WEEK, '%y%m%d'), '-', UPPER(SUBSTRING(MD5(CONCAT(a.id, w.n, RAND())), 1, 8))),
  a.id, a.customer_id, a.collector_id,
  pk.daily_amount * 7,
  'cash', 'collector',
  TIMESTAMP(CURDATE() - INTERVAL w.n WEEK, '09:40'),
  TIMESTAMP(CURDATE() - INTERVAL w.n WEEK, '09:40'),
  'approved', 2
FROM accounts a
JOIN packages pk ON pk.id = a.package_id
JOIN weeks w
WHERE a.package_id IS NOT NULL
  AND CURDATE() - INTERVAL w.n WEEK >= a.opened_on;

-- The lump sums: a fixed deposit is paid in once, so it gets one posting, not a trickle.
INSERT INTO postings (reference, account_id, customer_id, collector_id, amount, method, channel, posted_at, synced_at, status, approved_by)
SELECT
  CONCAT('SAV-', DATE_FORMAT(a.opened_on, '%y%m%d'), '-', UPPER(SUBSTRING(MD5(CONCAT(a.id, 'lump')), 1, 8))),
  a.id, a.customer_id, COALESCE(a.collector_id, 3), a.principal, 'transfer', 'transfer',
  TIMESTAMP(a.opened_on, '11:15'), TIMESTAMP(a.opened_on, '11:15'), 'approved', 2
FROM accounts a
JOIN products p ON p.id = a.product_id
WHERE p.code = 'fixed_deposit' AND a.principal > 0;

-- Fixed and target savings get a monthly standing amount.
INSERT INTO postings (reference, account_id, customer_id, collector_id, amount, method, channel, posted_at, synced_at, status, approved_by)
WITH RECURSIVE months (n) AS (
  SELECT 0 UNION ALL SELECT n + 1 FROM months WHERE n < 11
)
SELECT
  CONCAT('SAV-', DATE_FORMAT(CURDATE() - INTERVAL m.n MONTH, '%y%m%d'), '-', UPPER(SUBSTRING(MD5(CONCAT(a.id, m.n, 'mo')), 1, 8))),
  a.id, a.customer_id, COALESCE(a.collector_id, 3),
  ELT(1 + FLOOR(RAND() * 3), 40000, 50000, 60000),
  'transfer', 'office',
  TIMESTAMP(CURDATE() - INTERVAL m.n MONTH, '14:05'),
  TIMESTAMP(CURDATE() - INTERVAL m.n MONTH, '14:05'),
  'approved', 2
FROM accounts a
JOIN products p ON p.id = a.product_id
JOIN months m
WHERE p.code IN ('fixed_savings', 'target_savings')
  AND CURDATE() - INTERVAL m.n MONTH >= a.opened_on;

-- The group pays in monthly too.
INSERT INTO postings (reference, account_id, group_id, collector_id, amount, method, channel, posted_at, synced_at, status, approved_by)
WITH RECURSIVE months (n) AS (
  SELECT 0 UNION ALL SELECT n + 1 FROM months WHERE n < 11
)
SELECT
  CONCAT('SAV-', DATE_FORMAT(CURDATE() - INTERVAL m.n MONTH, '%y%m%d'), '-', UPPER(SUBSTRING(MD5(CONCAT(a.id, m.n, 'grp')), 1, 8))),
  a.id, a.group_id, 3, 200000, 'transfer', 'office',
  TIMESTAMP(CURDATE() - INTERVAL m.n MONTH, '16:20'),
  TIMESTAMP(CURDATE() - INTERVAL m.n MONTH, '16:20'),
  'approved', 2
FROM accounts a
JOIN months m
WHERE a.group_id IS NOT NULL
  AND CURDATE() - INTERVAL m.n MONTH >= a.opened_on;

-- Every balance is the sum of what was approved against it, so the figures always add up.
UPDATE accounts a
JOIN (
  SELECT account_id, SUM(amount) AS total FROM postings WHERE status = 'approved' GROUP BY account_id
) p ON p.account_id = a.id
SET a.balance = p.total;

-- A target or basket account that has reached what it is aiming for is ready.
UPDATE accounts SET status = 'matured'
 WHERE target_amount IS NOT NULL AND balance >= target_amount AND status = 'active';

-- ---------- money going out ----------
-- No fee column, and none wanted. Interest is only paid when an account is closed out
-- at maturity; an early exit returns the balance and nothing more. Notice is 48 hours.

INSERT INTO withdrawals (reference, account_id, customer_id, kind, amount, interest_amount, method, requested_by, status, notice_at, payable_from, decided_by, decided_at, created_at)
SELECT
  CONCAT('WDR-', DATE_FORMAT(CURDATE() - INTERVAL w.ago DAY, '%y%m%d'), '-', UPPER(SUBSTRING(MD5(CONCAT(c.id, w.ago)), 1, 8))),
  a.id, c.id, w.kind, w.amount, w.interest, w.method, 2, w.status,
  NOW() - INTERVAL w.ago DAY,
  NOW() - INTERVAL w.ago DAY + INTERVAL 48 HOUR,
  IF(w.status = 'pending', NULL, 1),
  IF(w.status = 'pending', NULL, NOW() - INTERVAL w.ago DAY),
  NOW() - INTERVAL w.ago DAY
FROM (
  -- code,        amount, interest, kind,       method,     status,     days ago
  SELECT 'BG-C-0139' AS code, 40000 AS amount, 0 AS interest, 'at_will' AS kind, 'cash'     AS method, 'pending'  AS status, 1 AS ago UNION ALL
  SELECT 'BG-C-0142',          20000,          0,             'at_will',         'transfer',           'pending',           2       UNION ALL
  SELECT 'BG-C-0151',          15000,          0,             'at_will',         'cash',               'pending',           3       UNION ALL
  SELECT 'BG-C-0158',          8000,           0,             'at_will',         'cash',               'approved',          4       UNION ALL
  SELECT 'BG-C-0171',          5000,           0,             'at_will',         'cash',               'paid',              9       UNION ALL
  SELECT 'BG-C-0124',          2500,           0,             'at_will',         'transfer',           'declined',          12
) w
JOIN customers c ON c.customer_code = w.code
JOIN accounts a ON a.customer_id = c.id
  AND a.product_id = (SELECT id FROM products WHERE code = 'individual_savings');

-- The one payout that has actually left the office comes off that account.
UPDATE accounts a
JOIN withdrawals w ON w.account_id = a.id AND w.status = 'paid'
SET a.balance = GREATEST(0, a.balance - w.amount);

-- ---------- collectors handing cash in ----------
-- The office has confirmed the older rounds; the last couple are still waiting to be counted.

INSERT INTO remittances (reference, collector_id, market_id, round_date, expected, handed_in, method, status, confirmed_by, confirmed_at)
SELECT
  CONCAT('REM-', DATE_FORMAT(r.day, '%y%m%d'), '-', UPPER(SUBSTRING(MD5(CONCAT(r.collector_id, r.day)), 1, 8))),
  r.collector_id, s.market_id, r.day, r.expected,
  -- Most rounds balance; one collector handed in short.
  IF(r.collector_id = 6 AND r.day = CURDATE() - INTERVAL 3 DAY, r.expected - 2000, r.expected),
  'cash',
  CASE
    WHEN r.day >= CURDATE() - INTERVAL 1 DAY THEN 'pending'
    WHEN r.collector_id = 6 AND r.day = CURDATE() - INTERVAL 3 DAY THEN 'short'
    ELSE 'confirmed'
  END,
  IF(r.day >= CURDATE() - INTERVAL 1 DAY, NULL, 2),
  IF(r.day >= CURDATE() - INTERVAL 1 DAY, NULL, TIMESTAMP(r.day, '18:30'))
FROM (
  SELECT collector_id, DATE(posted_at) AS day, SUM(amount) AS expected
  FROM postings
  WHERE status <> 'reversed' AND DATE(posted_at) >= CURDATE() - INTERVAL 6 DAY
  GROUP BY collector_id, DATE(posted_at)
) r
JOIN staff s ON s.id = r.collector_id
WHERE s.market_id IS NOT NULL;

-- ---------- loans ----------
-- Micro credit is 4% flat; business goal is 50% and names the thing the co-op buys.
-- The rate comes from the product, never from the form.

INSERT INTO loans (reference, product_id, customer_id, group_id, amount, interest_rate, term_months, purpose, item_description, item_cost, status, balance, created_by, decided_by, decided_at, disbursed_at, created_at)
SELECT
  CONCAT('LN-', DATE_FORMAT(NOW() - INTERVAL l.ago DAY, '%y%m%d'), '-', UPPER(SUBSTRING(MD5(CONCAT(COALESCE(l.code, l.gcode), l.ago)), 1, 8))),
  p.id,
  c.id,
  g.id,
  l.amount, pt.rate_pct, l.term, l.purpose, l.item, l.item_cost, l.status, l.balance, 2,
  IF(l.status = 'pending', NULL, 1),
  IF(l.status = 'pending', NULL, NOW() - INTERVAL l.ago DAY),
  IF(l.status IN ('active', 'repaid'), NOW() - INTERVAL l.ago DAY, NULL),
  NOW() - INTERVAL l.ago DAY
FROM (
  SELECT 'BG-C-0146' AS code, NULL AS gcode, 'micro_credit' AS product, 250000 AS amount, 6 AS term, 'Buy tomatoes in bulk' AS purpose, NULL AS item, NULL AS item_cost, 'pending' AS status, 0 AS balance, 3 AS ago UNION ALL
  SELECT 'BG-C-0142',          NULL,          'micro_credit',            120000,          4,         'Restock provisions',             NULL,        NULL,             'active',            124800,       45      UNION ALL
  SELECT 'BG-C-0139',          NULL,          'micro_credit',            80000,           3,         'New freezer',                    NULL,        NULL,             'repaid',            0,            150     UNION ALL
  SELECT 'BG-C-0151',          NULL,          'business_goal',           450000,          12,        'Grinding machine',               'Industrial grinding machine', 450000, 'active',     675000,       60      UNION ALL
  SELECT NULL,                 'BG-G-0001',   'micro_credit',            600000,          9,         'Bulk fabric purchase',           NULL,        NULL,             'pending',           0,            2
) l
JOIN products p ON p.code = l.product
JOIN product_terms pt ON pt.product_id = p.id AND pt.term_months = 0
LEFT JOIN customers c ON c.customer_code = l.code
LEFT JOIN saving_groups g ON g.group_code = l.gcode;

INSERT INTO loan_kyc (loan_id, date_of_birth, gender, home_address, state_of_residence, next_of_kin_name, next_of_kin_phone,
                      id_type, id_number, business_name, business_address, monthly_income,
                      guarantor_name, guarantor_phone, guarantor_address, guarantor_relation, consent_given, consent_at)
SELECT l.id, '1986-04-12', 'female', '14 Apapa Road, Ebute Metta', 'Lagos', 'Chinedu Okonkwo', '08035551200',
       'nin', '12345678901', 'Adaeze Tomatoes', 'Stall A07, Oyingbo Market', 180000,
       'Ngozi Okafor', '08061110144', 'Stall B12, Balogun Market', 'Sister', 1, NOW() - INTERVAL 3 DAY
FROM loans l WHERE l.status = 'pending';

INSERT INTO loan_repayments (loan_id, amount, collector_id, paid_at)
SELECT l.id, 8000, 3, NOW() - INTERVAL n.n WEEK
FROM loans l
JOIN (SELECT 1 AS n UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4) n
WHERE l.status = 'active';

-- ---------- communication ----------

INSERT INTO messages (channel, audience, body, sent_by, status, units, created_at) VALUES
  ('sms', 'all_savers',   'Business Growers: thank you for saving with us this month. Small small, e go gather!', 2, 'delivered', 412, NOW() - INTERVAL 5 DAY),
  ('sms', 'market:1',     'Balogun traders: our agent will come earlier tomorrow, 7am. No wahala.',               2, 'delivered', 94,  NOW() - INTERVAL 3 DAY),
  ('sms', 'customer:3',   'Grace, your fixed deposit matures this month. Come to the office when you ready.',     2, 'sent',      1,   NOW() - INTERVAL 1 DAY),
  ('sms', 'all_savers',   'Reminder: the office closes 4pm on Saturdays.',                                        2, 'queued',    412, NOW());

-- ---------- settings ----------

INSERT INTO role_permissions (role, permission, allowed) VALUES
  ('super_admin','manage_staff',1), ('super_admin','approve_withdrawals',1), ('super_admin','approve_loans',1),
  ('super_admin','edit_settings',1), ('super_admin','approve_postings',1), ('super_admin','confirm_remittance',1),
  ('super_admin','verify_savers',1), ('super_admin','send_messages',1),
  ('super_admin','manage_products',1), ('super_admin','manage_groups',1), ('super_admin','open_accounts',1),
  ('admin','manage_staff',0), ('admin','approve_withdrawals',1), ('admin','approve_loans',0),
  ('admin','edit_settings',0), ('admin','approve_postings',1), ('admin','confirm_remittance',1),
  ('admin','verify_savers',1), ('admin','send_messages',1),
  ('admin','manage_products',0), ('admin','manage_groups',1), ('admin','open_accounts',1),
  ('collector','post_collections',1), ('collector','request_new_saver',1), ('collector','hand_in_cash',1),
  ('collector','manage_products',0), ('collector','manage_groups',0), ('collector','open_accounts',0);

INSERT INTO settings (`key`, `value`) VALUES
  ('company_name',        'Business Growers Thrift & Credit Co-op'),
  -- 48 hours between asking for your money and collecting it.
  ('withdrawal_notice_hours', '48'),
  -- The SMS alert credit is the only thing the co-op charges for. There is no joining
  -- fee, no monthly fee, no cash-out fee and nothing taken off a payout.
  ('sms_unit_cost',       '4'),
  ('min_opening_amount',  '0'),
  ('currency',            'NGN'),
  ('office_address',      '[Office address]'),
  ('office_phone',        '[Phone number]'),
  ('office_email',        '[email address]');
