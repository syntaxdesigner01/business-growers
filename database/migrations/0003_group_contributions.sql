-- 0003 — attribute a group's postings to the member who brought the money.
--
-- The group still owns the money and is still paid out once; this only records who
-- handed it in, so a group can see who has put in what. No column is added:
-- postings.customer_id already exists and was simply always NULL on a group's
-- account, because SavingsService copied it from the account holder.
--
-- Not destructive. Existing group postings keep customer_id NULL and are reported
-- as "unattributed", so the parts still add up to the group's balance.

SET NAMES utf8mb4;
SET time_zone = '+01:00';

-- GroupRepository::contributions() groups a group's approved postings by payer.
ALTER TABLE postings
  ADD INDEX idx_postings_group_member (group_id, customer_id, status);
