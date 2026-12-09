// The demo database. seed-fixture.json is an export of the PHP app's own MySQL after loading
// database/schema.sql and database/seed.sql, so both start from exactly the same records,
// including the password and PIN hashes. Dates are moved forward so the history always
// ends today, as seed.sql's CURDATE() arithmetic did.
import { readFileSync } from "node:fs";
import type { Firestore } from "firebase-admin/firestore";

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

function fixture(): Record<string, Row[]> & { captured_on: string } {
  return JSON.parse(readFileSync(new URL("./seed-fixture.json", import.meta.url), "utf8"));
}

const lagosToday = () => new Date(Date.now() + 3_600_000).toISOString().slice(0, 10);

/** The key format of uniques/ — the same as unique() in lib/server/data/refs.ts. */
const uniqueKey = (kind: string, value: string) => `${kind}:${encodeURIComponent(value.trim().toLowerCase())}`;

const highest = (rows: Row[], column = "id") =>
  rows.reduce((max, row) => Math.max(max, Number(String(row[column]).replace(/^\D+-\D+-/, ""))), 0);

export async function seed(db: Firestore, asOf = lagosToday()): Promise<string> {
  const data = fixture();
  const shift = Math.round((Date.parse(asOf) - Date.parse(data.captured_on)) / 86_400_000);
  const date = (value: string | null): string | null => {
    if (value === null) return null;
    const moved = new Date(Date.parse(`${value.slice(0, 10)}T00:00:00Z`) + shift * 86_400_000);
    return moved.toISOString().slice(0, 10) + value.slice(10);
  };

  const writes: [string, string, object][] = [];
  const put = (collection: string, id: string | number, document: object) =>
    writes.push([collection, String(id), document]);

  for (const m of data.markets) {
    put("markets", m.id, { id: m.id, name: m.name, lga: m.lga, state: m.state });
    put("uniques", uniqueKey("market-name", m.name), { marketId: m.id });
  }

  for (const s of data.staff) {
    put("staff", s.id, {
      id: s.id,
      staffCode: s.staff_code,
      fullName: s.full_name,
      phone: s.phone,
      email: s.email,
      role: s.role,
      marketId: s.market_id,
      dailyTarget: s.daily_target,
      status: s.status,
      passwordHash: s.password_hash,
      pinHash: s.pin_hash,
      lastLoginAt: date(s.last_login_at),
      createdAt: date(s.created_at),
      deletedAt: date(s.deleted_at),
    });
    put("uniques", uniqueKey("staff-email", s.email), { staffId: s.id });
    put("uniques", uniqueKey("staff-phone", s.phone), { staffId: s.id });
  }

  const latest = (rows: Row[]) =>
    rows.filter((p) => p.status !== "reversed").map((p) => date(p.posted_at)!).sort().at(-1) ?? null;

  for (const c of data.customers) {
    put("customers", c.id, {
      id: c.id,
      code: c.customer_code,
      fullName: c.full_name,
      phone: c.phone,
      email: c.email,
      marketId: c.market_id,
      stall: c.stall,
      trade: c.trade,
      collectorId: c.collector_id,
      status: c.status,
      requestedBy: c.requested_by,
      approvedBy: c.approved_by,
      approvedAt: date(c.approved_at),
      createdAt: date(c.created_at),
      updatedAt: date(c.updated_at),
      lastPostedAt: latest(data.postings.filter((p) => p.customer_id === c.id)),
    });
  }

  for (const g of data.saving_groups) {
    put("saving_groups", g.id, {
      id: g.id,
      code: g.group_code,
      name: g.name,
      kind: g.kind,
      marketId: g.market_id,
      contactName: g.contact_name,
      contactPhone: g.contact_phone,
      collectorId: g.collector_id,
      status: g.status,
      approvedBy: g.approved_by,
      approvedAt: date(g.approved_at),
      createdAt: date(g.created_at),
      members: Object.fromEntries(
        data.group_members
          .filter((m) => m.group_id === g.id)
          .map((m) => [
            String(m.customer_id),
            { role: m.role, joinedOn: date(m.joined_on), leftOn: date(m.left_on), addedBy: m.added_by },
          ]),
      ),
    });
    put("uniques", uniqueKey("group-name", g.name), { groupId: g.id });
  }

  for (const p of data.products) {
    put("products", p.id, {
      id: p.id,
      code: p.code,
      name: p.name,
      family: p.family,
      holder: p.holder,
      requiresTerm: Boolean(p.requires_term),
      hasTarget: Boolean(p.has_target),
      withdrawAtWill: Boolean(p.withdraw_at_will),
      allowRollover: Boolean(p.allow_rollover),
      blurb: p.blurb,
      sortOrder: p.sort_order,
      active: Boolean(p.active),
      terms: data.product_terms
        .filter((t) => t.product_id === p.id)
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((t) => ({ termMonths: t.term_months, ratePct: t.rate_pct, label: t.label, sortOrder: t.sort_order })),
    });
  }

  for (const p of data.packages) {
    put("packages", p.id, {
      id: p.id,
      name: p.name,
      dailyAmount: p.daily_amount,
      daysTotal: p.days_total,
      active: Boolean(p.active),
      items: data.package_items
        .filter((i) => i.package_id === p.id)
        .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
        .map((i) => ({ id: i.id, item: i.item, quantity: i.quantity })),
    });
  }

  const productOf = new Map<number, number>();
  for (const a of data.accounts) {
    productOf.set(a.id, a.product_id);
    put("accounts", a.id, {
      id: a.id,
      accountNo: a.account_no,
      productId: a.product_id,
      customerId: a.customer_id,
      groupId: a.group_id,
      packageId: a.package_id,
      termMonths: a.term_months,
      ratePct: a.rate_pct,
      targetAmount: a.target_amount,
      principal: a.principal,
      balance: a.balance,
      interestPaid: a.interest_paid,
      openedOn: date(a.opened_on),
      maturesOn: date(a.matures_on),
      status: a.status,
      rolledFromAccountId: a.rolled_from_account_id,
      collectorId: a.collector_id,
      note: a.note,
      createdBy: a.created_by,
      closedAt: date(a.closed_at),
      closedBy: a.closed_by,
      createdAt: date(a.created_at),
      updatedAt: date(a.updated_at),
      lastPaidAt: latest(data.postings.filter((p) => p.account_id === a.id)),
    });
  }

  for (const p of data.postings) {
    const postedAt = date(p.posted_at)!;
    put("postings", p.reference, {
      id: p.id,
      reference: p.reference,
      accountId: p.account_id,
      productId: productOf.get(p.account_id),
      customerId: p.customer_id,
      groupId: p.group_id,
      collectorId: p.collector_id,
      amount: p.amount,
      method: p.method,
      channel: p.channel,
      postedAt,
      postedDay: postedAt.slice(0, 10),
      syncedAt: date(p.synced_at),
      status: p.status,
      approvedBy: p.approved_by,
      note: p.note,
    });
  }

  for (const w of data.withdrawals) {
    put("withdrawals", w.id, {
      id: w.id,
      reference: w.reference,
      accountId: w.account_id,
      customerId: w.customer_id,
      groupId: w.group_id,
      kind: w.kind,
      amount: w.amount,
      interestAmount: w.interest_amount,
      method: w.method,
      bankName: w.bank_name,
      bankAccountNo: w.account_no,
      requestedBy: w.requested_by,
      status: w.status,
      noticeAt: date(w.notice_at),
      payableFrom: date(w.payable_from),
      decidedBy: w.decided_by,
      decidedAt: date(w.decided_at),
      createdAt: date(w.created_at),
    });
  }

  for (const l of data.loans) {
    const kyc = data.loan_kyc.find((k) => k.loan_id === l.id);
    put("loans", l.id, {
      id: l.id,
      reference: l.reference,
      productId: l.product_id,
      customerId: l.customer_id,
      groupId: l.group_id,
      amount: l.amount,
      interestRate: l.interest_rate,
      termMonths: l.term_months,
      purpose: l.purpose,
      itemDescription: l.item_description,
      itemCost: l.item_cost,
      status: l.status,
      balance: l.balance,
      createdBy: l.created_by,
      decidedBy: l.decided_by,
      decidedAt: date(l.decided_at),
      disbursedAt: date(l.disbursed_at),
      createdAt: date(l.created_at),
      kyc: kyc ? { ...kyc, consent_at: date(kyc.consent_at) } : null,
      repayments: data.loan_repayments
        .filter((r) => r.loan_id === l.id)
        .map((r) => ({ id: r.id, amount: r.amount, collectorId: r.collector_id, paidAt: date(r.paid_at) })),
    });
  }

  for (const r of data.remittances) {
    const roundDate = date(r.round_date)!;
    put("remittances", `${r.collector_id}_${roundDate}`, {
      id: r.id,
      reference: r.reference,
      collectorId: r.collector_id,
      marketId: r.market_id,
      roundDate,
      expected: r.expected,
      handedIn: r.handed_in,
      method: r.method,
      status: r.status,
      confirmedBy: r.confirmed_by,
      confirmedAt: date(r.confirmed_at),
      note: r.note,
    });
  }

  for (const m of data.messages) {
    put("messages", m.id, {
      id: m.id,
      channel: m.channel,
      audience: m.audience,
      body: m.body,
      sentBy: m.sent_by,
      status: m.status,
      units: m.units,
      createdAt: date(m.created_at),
    });
  }

  for (const role of ["super_admin", "admin", "collector"]) {
    put("role_permissions", role, Object.fromEntries(
      data.role_permissions.filter((p) => p.role === role).map((p) => [p.permission, Boolean(p.allowed)]),
    ));
  }
  for (const s of data.settings) put("settings", s.key, { value: s.value });

  const counters: Record<string, number> = {
    markets: highest(data.markets),
    staff: highest(data.staff),
    staff_codes: highest(data.staff, "staff_code"),
    customers: highest(data.customers),
    customer_codes: highest(data.customers, "customer_code"),
    saving_groups: highest(data.saving_groups),
    group_codes: highest(data.saving_groups, "group_code"),
    accounts: highest(data.accounts),
    account_numbers: highest(data.accounts, "account_no"),
    packages: highest(data.packages),
    package_items: highest(data.package_items),
    withdrawals: highest(data.withdrawals),
    loans: highest(data.loans),
    loan_repayments: highest(data.loan_repayments),
    remittances: highest(data.remittances),
  };
  for (const [name, last] of Object.entries(counters)) put("counters", name, { last });

  // A Firestore batch holds at most 500 writes.
  for (let start = 0; start < writes.length; start += 400) {
    const batch = db.batch();
    for (const [collection, id, document] of writes.slice(start, start + 400)) {
      batch.set(db.collection(collection).doc(id), document);
    }
    await batch.commit();
  }
  return `Seeded ${data.staff.length} staff, ${data.customers.length} savers, ${data.accounts.length} accounts and ${data.postings.length} postings.`;
}
