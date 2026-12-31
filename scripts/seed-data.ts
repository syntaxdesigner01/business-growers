// The demo database, generated rather than transcribed. It builds a co-op mid-life: savers on
// cards at different daily amounts and different points in their 31 days, one card a single box
// from rolling, one that has already rolled, a saver holding three at once, money waiting on
// approval and a reversal on the record.
//
// The staff password hashes are the ones the README documents, kept here so the documented
// sign-ins keep working. Everything else is made up here.
import type { Firestore } from "firebase-admin/firestore";

const CYCLE_DAYS = 31;
const MIN_DAILY = 200;

// bcrypt of "super12345", "admin12345" and "Collect0r!" — see README.md. Every role signs in
// with a password now; a collector's is no shorter or simpler than anyone else's.
const SUPER_HASH = "$2y$12$eNf4LTGqR86CwrlP9V0YAOKEsWPJ/UoNLElNnTCRW1x/5v7KRCKv6";
const ADMIN_HASH = "$2y$12$Oe/6lza7D3RiY1FWGD5NsutbUYWbLt2tEh/cKpo9zxbUKbr3cXW2O";
const COLLECTOR_HASH = "$2b$12$0NI9kMnCLnOXwG/DRnMf5uc8zBS5kegfP.me13aIRWmfvJOkf7xiG";

const lagosToday = () => new Date(Date.now() + 3_600_000).toISOString().slice(0, 10);
const at = (date: string, time = "09:15:00") => `${date} ${time}`;
const back = (from: string, days: number) =>
  new Date(Date.parse(`${from}T00:00:00Z`) - days * 86_400_000).toISOString().slice(0, 10);
/** "2026-12" shifted by whole months, the same way lib/server/time.ts does it. */
const shiftMonth = (month: string, by: number) => {
  const d = new Date(Date.parse(`${month}-01T00:00:00Z`));
  d.setUTCMonth(d.getUTCMonth() + by);
  return d.toISOString().slice(0, 7);
};

/** The key format of uniques/ — the same as unique() in lib/server/data/refs.ts. */
const uniqueKey = (kind: string, value: string) => `${kind}:${encodeURIComponent(value.trim().toLowerCase())}`;
const code = (kind: string, n: number) => `BG-${kind}-${String(n).padStart(4, "0")}`;
const reference = (prefix: string, date: string, n: number) =>
  `${prefix}-${date.slice(2, 4)}${date.slice(5, 7)}${date.slice(8, 10)}-DEMO${String(n).padStart(4, "0")}`;

const MARKETS = [
  { id: 1, name: "Balogun Market", lga: "Lagos Island" },
  { id: 2, name: "Oyingbo Market", lga: "Lagos Mainland" },
  { id: 3, name: "Mile 12 Market", lga: "Kosofe" },
  { id: 4, name: "Ojuwoye Market", lga: "Mushin" },
  { id: 5, name: "Ladipo Market", lga: "Mushin" },
  { id: 6, name: "Idumota Market", lga: "Lagos Island" },
];

const STAFF = [
  { id: 1, role: "super_admin", name: "Admin Super", email: "superadmin", phone: "08030000001", market: null, target: 0, salary: 15_000 },
  { id: 2, role: "admin", name: "Oluwaseun Adeyemi", email: "admin", phone: "08030000002", market: null, target: 0, salary: 12_000 },
  { id: 3, role: "collector", name: "Ifunanya Q. Ezieke", email: "ifunanya", phone: "08030000003", market: 1, target: 110_000, salary: 8_000 },
  { id: 4, role: "collector", name: "NiceZ Brad", email: "nicez", phone: "08030000004", market: 2, target: 80_000, salary: 8_000 },
  { id: 5, role: "collector", name: "Tunde Adewale", email: "tunde", phone: "08030000005", market: 3, target: 90_000, salary: 8_000 },
  { id: 6, role: "collector", name: "Chioma Okafor", email: "chioma", phone: "08030000006", market: 4, target: 60_000, salary: 8_000 },
  { id: 7, role: "collector", name: "Musa Bello", email: "musa", phone: "08030000007", market: 5, target: 75_000, salary: 8_000 },
  // Not on the payroll, so the Salaries screen has somebody to add.
  { id: 8, role: "admin", name: "Kemi Nnamdi", email: "kemi", phone: "08030000008", market: null, target: 0, salary: null },
];

const PERMISSIONS: Record<string, Record<string, boolean>> = {
  super_admin: {
    approve_loans: true, approve_postings: true, approve_withdrawals: true, confirm_remittance: true,
    edit_settings: true, manage_staff: true, open_cards: true, send_messages: true, verify_savers: true,
  },
  admin: {
    approve_loans: false, approve_postings: true, approve_withdrawals: true, confirm_remittance: true,
    edit_settings: false, manage_staff: false, open_cards: true, send_messages: true, verify_savers: true,
  },
  collector: { hand_in_cash: true, open_cards: false, post_collections: true, request_new_saver: true, request_withdrawals: true },
};

const SAVERS = [
  { name: "Adaeze Okonkwo", trade: "Tomatoes", stall: "A07", market: 2, collector: 4 },
  { name: "Ngozi Eze", trade: "Pepper", stall: "B12", market: 1, collector: 3 },
  { name: "Fatima Yusuf", trade: "Rice", stall: "C03", market: 1, collector: 3 },
  { name: "Emeka Nwosu", trade: "Plantain", stall: "D21", market: 1, collector: 3 },
  { name: "Bisi Adebayo", trade: "Tailoring", stall: "E09", market: 1, collector: 3 },
  { name: "Chinedu Obi", trade: "Yam", stall: "F14", market: 1, collector: 3 },
  { name: "Halima Sani", trade: "Fish", stall: "G02", market: 2, collector: 4 },
  { name: "Tope Ogunleye", trade: "Fabric", stall: "H18", market: 2, collector: 4 },
  { name: "Uche Nnaji", trade: "Phone repairs", stall: "J05", market: 2, collector: 4 },
  { name: "Aisha Lawal", trade: "Groundnut", stall: "K11", market: 3, collector: 5 },
  { name: "Segun Falade", trade: "Palm oil", stall: "L07", market: 3, collector: 5 },
  { name: "Grace Umeh", trade: "Vegetables", stall: "M20", market: 3, collector: 5 },
  { name: "Ibrahim Danjuma", trade: "Meat", stall: "N04", market: 4, collector: 6 },
  { name: "Blessing Agu", trade: "Provisions", stall: "P16", market: 4, collector: 6 },
  { name: "Yemi Shodipo", trade: "Shoes", stall: "Q08", market: 5, collector: 7 },
  { name: "Zainab Bello", trade: "Spices", stall: "R13", market: 5, collector: 7 },
  { name: "Obinna Eze", trade: "Electronics", stall: "S01", market: 5, collector: 7 },
  { name: "Folake Ajayi", trade: "Bread", stall: "T19", market: 2, collector: 4 },
  // Waiting on the office — the Onboarding screen needs something to verify.
  { name: "Kelechi Oduya", trade: "Cassava", stall: "U06", market: 1, collector: 3, pending: true },
  { name: "Maryam Idris", trade: "Beans", stall: "V10", market: 3, collector: 5, pending: true },
];

/**
 * What the co-op spent. Enough shape for the Finance screens to have something to show: a
 * payroll run, the market rents, and the small running costs. `ago` is days back from today.
 */
const EXPENSES: {
  category: string; amount: number; ago: number; method: "cash" | "transfer";
  payee: string; market: number | null; staff: number | null; note: string | null;
}[] = [
  { category: "rent", amount: 12_000, ago: 0, method: "transfer", payee: "Lagos Island LG", market: 1, staff: null, note: "Stall rent, December" },
  { category: "transport", amount: 1_500, ago: 0, method: "cash", payee: "Ifunanya Q. Ezieke", market: 1, staff: 3, note: "Danfo fare, week 3" },
  { category: "stationery", amount: 3_500, ago: 2, method: "cash", payee: "Jide Prints", market: null, staff: null, note: "200 contribution cards" },
  { category: "bank_charges", amount: 850, ago: 8, method: "transfer", payee: "GTBank", market: null, staff: null, note: null },
  { category: "transport", amount: 1_200, ago: 9, method: "cash", payee: "Tunde Adewale", market: 3, staff: 5, note: "Danfo fare, week 2" },
];

/**
 * Each card the demo needs. `daysPaid` is what has been approved; a card at CYCLE_DAYS - 1 is
 * the one to use by hand for watching a roll happen.
 */
const CARDS: { saver: number; daily: number; daysPaid: number; note?: string; rolled?: boolean }[] = [
  { saver: 1, daily: 1000, daysPaid: 30, note: "One box from rolling — approve one more to watch it roll." },
  { saver: 1, daily: 200, daysPaid: 0, note: "Opened today, nothing on it yet." },
  { saver: 2, daily: 500, daysPaid: 18 },
  { saver: 3, daily: 1000, daysPaid: 7 },
  { saver: 4, daily: 5000, daysPaid: 24 },
  { saver: 5, daily: 200, daysPaid: 3 },
  { saver: 6, daily: 1000, daysPaid: 12 },
  { saver: 7, daily: 500, daysPaid: 29 },
  { saver: 8, daily: 2000, daysPaid: 15 },
  { saver: 9, daily: 1000, daysPaid: 1 },
  { saver: 10, daily: 500, daysPaid: 22 },
  { saver: 11, daily: 1000, daysPaid: 9 },
  { saver: 12, daily: 200, daysPaid: 31, rolled: true, note: "Finished and rolled — the co-op kept one day." },
  { saver: 13, daily: 5000, daysPaid: 6 },
  { saver: 14, daily: 1000, daysPaid: 27 },
  { saver: 15, daily: 500, daysPaid: 14 },
  { saver: 16, daily: 1000, daysPaid: 4 },
  { saver: 17, daily: 2000, daysPaid: 20 },
  { saver: 18, daily: 1000, daysPaid: 11 },
  // One saver running three at once, each counting on its own.
  { saver: 2, daily: 1000, daysPaid: 5 },
  { saver: 2, daily: 5000, daysPaid: 25 },
];

/**
 * Every collection the app owns. Seeding writes its own documents by id, so anything the app
 * created since the last seed — a staff member added through the console, a card opened by hand —
 * would survive while `counters` was reset underneath it, and the next record created would be
 * handed an id that is already taken. So a seed empties these first: it is a reset, not a merge.
 */
const OWNED = [
  "audit_log", "cards", "commissions", "counters", "customer_kyc", "customers", "expenses", "loans",
  "markets", "messages", "postings", "remittances", "remittance_paybacks", "role_permissions", "salary_payments",
  "sessions", "settings", "staff", "staff_kyc", "uniques", "withdrawals",
];

async function empty(db: Firestore): Promise<number> {
  let removed = 0;
  for (const collection of OWNED) {
    // Pages of 300, because a batch takes 500 writes and a collection may hold far more.
    for (;;) {
      const page = await db.collection(collection).limit(300).get();
      if (page.empty) break;
      const batch = db.batch();
      page.docs.forEach((doc) => batch.delete(doc.ref));
      await batch.commit();
      removed += page.size;
      if (page.size < 300) break;
    }
  }
  return removed;
}

export async function seed(db: Firestore, asOf = lagosToday()): Promise<string> {
  const cleared = await empty(db);
  const writes: [string, string, object][] = [];
  const put = (collection: string, id: string | number, document: object) =>
    writes.push([collection, String(id), document]);
  const stamp = at(asOf, "08:00:00");

  for (const market of MARKETS) {
    put("markets", market.id, { id: market.id, name: market.name, lga: market.lga, state: "Lagos" });
    put("uniques", uniqueKey("market-name", market.name), { marketId: market.id });
  }

  for (const person of STAFF) {
    const email = `${person.email}@businessgrowers.local`;
    put("staff", person.id, {
      id: person.id,
      staffCode: code("S", person.id),
      fullName: person.name,
      phone: person.phone,
      email,
      role: person.role,
      marketId: person.market,
      dailyTarget: person.target,
      monthlySalary: person.salary,
      status: "active",
      passwordHash: person.role === "collector" ? COLLECTOR_HASH : person.id === 1 ? SUPER_HASH : ADMIN_HASH,
      lastLoginAt: null,
      createdAt: stamp,
      deletedAt: null,
    });
    put("uniques", uniqueKey("staff-email", email), { staffId: person.id });
    put("uniques", uniqueKey("staff-phone", person.phone), { staffId: person.id });
    // Filled in, not blank: a section that always reads empty looks broken rather than empty.
    const origin = ["Lagos", "Anambra", "Oyo", "Kano", "Enugu"][person.id % 5];
    put("staff_kyc", person.id, {
      staff_id: person.id,
      nin: String(10_000_000_000 + person.id * 37).slice(0, 11),
      state_of_origin: origin,
      lga_of_origin: { Lagos: "Ikeja", Anambra: "Awka North", Oyo: "Ibadan North", Kano: "Nassarawa", Enugu: "Enugu East" }[origin],
      state_of_residence: "Lagos",
      home_address: `${person.id * 7} Market Road, Lagos`,
      photo_path: null,
    });
  }

  for (const [role, allowed] of Object.entries(PERMISSIONS)) put("role_permissions", role, allowed);

  SAVERS.forEach((saver, index) => {
    const id = index + 1;
    const phone = `0803100${String(1000 + id).slice(-4)}`;
    put("customers", id, {
      id,
      code: code("C", id),
      fullName: saver.name,
      phone,
      email: null,
      marketId: saver.market,
      stall: saver.stall,
      trade: saver.trade,
      collectorId: saver.collector,
      status: saver.pending ? "pending" : "active",
      requestedBy: saver.pending ? saver.collector : null,
      // The device's idempotency key. Only a request sent from the market carries one.
      requestRef: saver.pending ? `SVR-${asOf.replaceAll("-", "").slice(2)}-SEED${String(id).padStart(4, "0")}` : null,
      approvedBy: saver.pending ? null : 2,
      approvedAt: saver.pending ? null : stamp,
      createdAt: stamp,
      updatedAt: stamp,
      lastPostedAt: null,
    });
    put("uniques", uniqueKey("customer-phone", phone), { customerId: id });
  });

  // ---- cards, and the postings that filled them ----
  let cardId = 0;
  let cardNo = 0;
  let postingNo = 0;
  const lastPaid = new Map<number, string>();

  for (const plan of CARDS) {
    cardId += 1;
    cardNo += 1;
    const id = cardId;
    const saver = SAVERS[plan.saver - 1];
    const openedOn = back(asOf, Math.max(plan.daysPaid, 1) + 2);
    const complete = plan.daysPaid >= CYCLE_DAYS;

    // One posting per week of saving, so a card's history looks collected, not generated.
    let filled = 0;
    while (filled < plan.daysPaid) {
      const days = Math.min(plan.daysPaid - filled, filled === 0 ? 1 : 5);
      postingNo += 1;
      const postedDay = back(asOf, Math.max(0, plan.daysPaid - filled - 1));
      const postedAt = at(postedDay, "10:30:00");
      put("postings", reference("SAV", postedDay, postingNo), {
        id: Date.now() * 1000 + postingNo,
        reference: reference("SAV", postedDay, postingNo),
        cardId: id,
        customerId: plan.saver,
        collectorId: saver.collector,
        days,
        dailyAmount: plan.daily,
        amount: days * plan.daily,
        method: "cash",
        channel: "collector",
        postedAt,
        postedDay,
        syncedAt: postedAt,
        status: "approved",
        approvedBy: 2,
        decidedAt: null,
        note: null,
      });
      lastPaid.set(id, postedAt);
      if ((lastPaid.get(-plan.saver) ?? "") < postedAt) lastPaid.set(-plan.saver, postedAt);
      filled += days;
    }

    put("cards", id, {
      id,
      cardNo: code("K", cardNo),
      customerId: plan.saver,
      dailyAmount: plan.daily,
      cycleDays: CYCLE_DAYS,
      daysPaid: plan.daysPaid,
      withdrawnAmount: 0,
      commissionAmount: complete ? plan.daily : 0,
      commissionTakenAt: complete ? at(asOf, "07:00:00") : null,
      status: complete ? "completed" : "active",
      openedOn,
      completedOn: complete ? asOf : null,
      rolledFromCardId: null,
      rolledToCardId: null,
      collectorId: saver.collector,
      note: plan.note ?? null,
      createdBy: 2,
      closedAt: null,
      closedBy: null,
      createdAt: at(openedOn, "08:30:00"),
      updatedAt: stamp,
      lastPaidAt: lastPaid.get(id) ?? null,
    });

    if (complete) {
      put("commissions", id, {
        cardId: id,
        customerId: plan.saver,
        collectorId: saver.collector,
        dailyAmount: plan.daily,
        daysPaid: plan.daysPaid,
        amount: plan.daily,
        reason: "cycle_complete",
        withdrawalId: null,
        takenAt: at(asOf, "07:00:00"),
        takenBy: null,
      });
      // The card it rolled into, empty and ready.
      cardId += 1;
      cardNo += 1;
      put("cards", cardId, {
        id: cardId,
        cardNo: code("K", cardNo),
        customerId: plan.saver,
        dailyAmount: plan.daily,
        cycleDays: CYCLE_DAYS,
        daysPaid: 0,
        withdrawnAmount: 0,
        commissionAmount: 0,
        commissionTakenAt: null,
        status: "active",
        openedOn: asOf,
        completedOn: null,
        rolledFromCardId: id,
        rolledToCardId: null,
        collectorId: saver.collector,
        note: null,
        createdBy: null,
        closedAt: null,
        closedBy: null,
        createdAt: at(asOf, "07:00:00"),
        updatedAt: at(asOf, "07:00:00"),
        lastPaidAt: null,
      });
      writes.find(([c, key]) => c === "cards" && key === String(id))![2] = {
        ...(writes.find(([c, key]) => c === "cards" && key === String(id))![2] as object),
        rolledToCardId: cardId,
      };
    }
  }

  SAVERS.forEach((_, index) => {
    const id = index + 1;
    const seen = lastPaid.get(-id);
    if (!seen) return;
    const row = writes.find(([c, key]) => c === "customers" && key === String(id))!;
    row[2] = { ...(row[2] as object), lastPostedAt: seen };
  });

  // Waiting on the office: today's round, not yet approved.
  const today = asOf;
  [3, 6, 9].forEach((cardIndex, n) => {
    postingNo += 1;
    const card = CARDS[cardIndex - 1];
    const saver = SAVERS[card.saver - 1];
    put("postings", reference("SAV", today, postingNo), {
      id: Date.now() * 1000 + postingNo,
      reference: reference("SAV", today, postingNo),
      cardId: cardIndex,
      customerId: card.saver,
      collectorId: saver.collector,
      days: n + 1,
      dailyAmount: card.daily,
      amount: (n + 1) * card.daily,
      method: "cash",
      channel: "collector",
      postedAt: at(today, "11:00:00"),
      postedDay: today,
      syncedAt: at(today, "11:05:00"),
      status: "pending",
      approvedBy: null,
      decidedAt: null,
      note: null,
    });
  });

  // One that was taken back, so the ledger has a reversal on it.
  postingNo += 1;
  const reversedDay = back(asOf, 4);
  put("postings", reference("SAV", reversedDay, postingNo), {
    id: Date.now() * 1000 + postingNo,
    reference: reference("SAV", reversedDay, postingNo),
    cardId: 3,
    customerId: CARDS[2].saver,
    collectorId: SAVERS[CARDS[2].saver - 1].collector,
    days: 2,
    dailyAmount: CARDS[2].daily,
    amount: 2 * CARDS[2].daily,
    method: "cash",
    channel: "collector",
    postedAt: at(reversedDay, "12:00:00"),
    postedDay: reversedDay,
    syncedAt: at(reversedDay, "12:00:00"),
    status: "reversed",
    approvedBy: 2,
    decidedAt: at(reversedDay, "16:40:00"),
    note: "Counted twice on the round.",
  });

  // ---- loans ----
  const REPAID = 26_000; // the one repayment recorded against the running loan below
  const loans = [
    { id: 1, kind: "micro_credit", freq: "weekly", customer: 2, amount: 150_000, rate: 6, term: 6, status: "active" },
    { id: 2, kind: "business_goal", freq: "monthly", customer: 8, amount: 400_000, rate: 8, term: 12, status: "pending" },
  ];
  for (const l of loans) {
    put("loans", l.id, {
      id: l.id,
      reference: reference("LN", asOf, l.id),
      kind: l.kind,
      customerId: l.customer,
      amount: l.amount,
      repaymentFrequency: l.freq,
      interestRate: l.rate,
      termMonths: l.term,
      purpose: l.kind === "micro_credit" ? "More stock before the festive season" : null,
      itemDescription: l.kind === "business_goal" ? "Deep freezer" : null,
      itemCost: l.kind === "business_goal" ? 400_000 : null,
      status: l.status,
      // What is still owed: principal plus the flat interest, less what has come back. The
      // repayment below has to come off here too, or the books show a loan nobody has repaid
      // sitting beside a repayment that never happened.
      balance: l.status === "active" ? l.amount + Math.round((l.amount * l.rate) / 100) - REPAID : 0,
      createdBy: 2,
      decidedBy: l.status === "active" ? 1 : null,
      decidedAt: l.status === "active" ? stamp : null,
      disbursedAt: l.status === "active" ? stamp : null,
      createdAt: stamp,
      kyc: {
        loan_id: l.id, date_of_birth: "1986-04-12", gender: "female",
        home_address: "14 Apapa Road, Ebute Metta", state_of_residence: "Lagos",
        next_of_kin_name: "Chinedu Okonkwo", next_of_kin_phone: "08035551200",
        id_type: "nin", id_number: "12345678901", bvn: null,
        business_name: `${SAVERS[l.customer - 1].trade} stall`,
        business_address: `Stall ${SAVERS[l.customer - 1].stall}`,
        monthly_income: 180_000, guarantor_name: "Ngozi Okafor", guarantor_phone: "08061110144",
        guarantor_address: "Stall B12, Balogun Market", guarantor_relation: "Sister",
        consent_given: 1, consent_at: stamp,
      },
      repayments: l.status === "active"
        ? [{ id: 1, amount: 26_000, collectorId: 4, paidAt: at(back(asOf, 7), "14:00:00") }]
        : [],
    });
  }

  // ---- remittances ---------------------------------------------------------------------
  // A collector walks their market, then hands the cash in at the end of the round. Only two of
  // these used to be seeded, with invented figures, so the books read as if five collectors had
  // been holding every naira they had ever taken — a float of nearly half a million against an
  // office with less than nothing in it, and one collector appearing to hand in money nobody
  // had collected. Every round now comes from the postings themselves.
  // What each collector marked, by round, from the postings already queued above.
  const rounds = new Map<string, { collector: number; day: string; amount: number }>();
  for (const [collection, , document] of writes) {
    if (collection !== "postings") continue;
    const p = document as { collectorId: number; postedDay: string; amount: number; status: string };
    if (p.status !== "approved" && p.status !== "pending") continue;
    const key = `${p.collectorId}_${p.postedDay}`;
    const round = rounds.get(key) ?? { collector: p.collectorId, day: p.postedDay, amount: 0 };
    round.amount += p.amount;
    rounds.set(key, round);
  }

  // Today's rounds are still in the collectors' pockets — that is what the office is looking at,
  // and what the collector float on the Finance overview is counting.
  const done = [...rounds.entries()].filter(([, r]) => r.day < asOf).sort((a, b) => a[0].localeCompare(b[0]));
  // One of them came up short, so the Reconciliation screen has the thing it exists to show.
  // The biggest recent round, because a shortfall on ₦1,400 is not worth anybody's attention.
  // Recent, so the default "this month" view shows it rather than hiding it in an old period.
  const recent = back(asOf, 14);
  const shortKey = done.filter(([, r]) => r.amount >= 4_000 && r.day >= recent)
    .sort((a, b) => b[1].amount - a[1].amount)[0]?.[0] ?? null;

  // The newest finished round is left uncounted, so the office opens the screen with something
  // actually waiting on it — and so "nobody has counted this" has a row of its own to render.
  const openKey = done.length > 0 ? done[done.length - 1][0] : null;

  // An older round the office eventually gave up on, so the write-off has data: the ledger kind,
  // the "Owed by collectors" figure and the settled-either-way state all need one to render.
  const writtenKey = done.filter(([key, r]) => key !== shortKey && key !== openKey
    && r.amount >= 4_000 && r.day < recent).sort((a, b) => b[1].amount - a[1].amount)[0]?.[0] ?? null;

  const marketOf = new Map(STAFF.map((person) => [person.id, person.market]));
  let remitNo = 0;
  let shortId = 0;
  let shortMissing = 0;
  for (const [key, round] of done) {
    remitNo += 1;
    const short = key === shortKey;
    const written = key === writtenKey;
    const open = key === openKey && !short && !written;
    const missing = short || written ? Math.min(2_000, Math.floor(round.amount / 10)) : 0;
    const countedAt = open ? null : at(round.day, missing > 0 ? "17:45:00" : "17:30:00");
    if (short) { shortId = remitNo; shortMissing = missing; }
    put("remittances", key, {
      id: remitNo,
      reference: reference("REM", round.day, remitNo),
      collectorId: round.collector,
      marketId: marketOf.get(round.collector) ?? null,
      roundDate: round.day,
      expected: round.amount,
      // What the collector declared on the phone, kept even once the office's count supersedes it.
      handedIn: round.amount - missing,
      // Null until a person counts it, which is not the same as counting zero.
      counted: open ? null : round.amount - missing,
      countedBy: open ? null : 2,
      countedAt,
      // Given up on: the money never came back, so it stopped being a debt and became a loss.
      writtenOff: written ? missing : 0,
      writtenOffBy: written ? 1 : null,
      writtenOffAt: written ? at(back(round.day, -10), "09:15:00") : null,
      method: "cash",
      status: open ? "pending" : short ? "disputed" : "approved",
      confirmedBy: open ? null : 2,
      confirmedAt: countedAt,
      note: short ? `\u20a6${missing.toLocaleString("en-US")} short \u2014 collector checking.`
        : written ? `\u20a6${missing.toLocaleString("en-US")} never came back. Written off.` : null,
      createdAt: at(round.day, "17:20:00"),
    });
  }

  // Part of the short round came back the next week, so the payback path has data and the
  // disputed round carries a real outstanding figure rather than the whole gap.
  let paybackNo = 0;
  if (shortId > 0 && shortMissing > 1) {
    const round = done.find(([key]) => key === shortKey)![1];
    paybackNo += 1;
    put("remittance_paybacks", paybackNo, {
      id: paybackNo,
      remittanceId: shortId,
      amount: Math.floor(shortMissing / 2),
      paidOn: round.day < back(asOf, 3) ? back(asOf, 2) : asOf,
      method: "cash",
      note: "Brought part of it back.",
      recordedBy: 2,
      createdAt: at(round.day < back(asOf, 3) ? back(asOf, 2) : asOf, "11:00:00"),
    });
  }

  // ---- what the co-op spent -------------------------------------------------------------
  let expenseNo = 0;
  const expense = (
    category: string, amount: number, day: string, method: "cash" | "transfer",
    payee: string, market: number | null, staffId: number | null, note: string | null,
  ) => {
    expenseNo += 1;
    put("expenses", expenseNo, {
      id: expenseNo,
      reference: reference("EXP", day, expenseNo),
      category, amount,
      spentAt: day,
      method, payee, note,
      marketId: market,
      staffId,
      status: "recorded",
      voidedAt: null,
      voidedBy: null,
      createdBy: 1,
      createdAt: at(day, "17:30:00"),
    });
    return expenseNo;
  };

  for (const row of EXPENSES) {
    expense(row.category, row.amount, back(asOf, row.ago), row.method, row.payee, row.market, row.staff, row.note);
  }

  // Last month's payroll, paid. One expense each, so a collector's salary lands on their market.
  const payMonth = shiftMonth(asOf.slice(0, 7), -1);
  const payDay = `${payMonth}-28`;
  for (const person of STAFF) {
    if (!person.salary) continue;
    const id = expense("salaries", person.salary, payDay, "transfer", person.name, person.market, person.id,
      `Salary for ${payMonth}`);
    put("salary_payments", `${person.id}_${payMonth}`, {
      staffId: person.id,
      month: payMonth,
      expected: person.salary,
      amount: person.salary,
      note: null,
      expenseId: id,
      paidAt: at(payDay, "16:00:00"),
      paidBy: 1,
    });
  }

  put("settings", "company_name", { value: "Business Growers Thrift & Credit Co-op" });
  put("settings", "currency", { value: "NGN" });
  put("settings", "cycle_days", { value: String(CYCLE_DAYS) });
  put("settings", "min_daily_amount", { value: String(MIN_DAILY) });
  put("settings", "commission_days_per_cycle", { value: "1" });
  put("settings", "withdrawal_notice_days", { value: "2" });
  put("settings", "weekly_rate", { value: "6" });
  put("settings", "monthly_rate", { value: "8" });
  put("settings", "sms_unit_cost", { value: "4" });
  put("settings", "office_address", { value: "[Office address]" });
  put("settings", "office_email", { value: "[email address]" });
  put("settings", "office_phone", { value: "[Phone number]" });

  // Every counter the services allocate from. One left out means the next record created
  // through the app starts from 1 and lands on top of a seeded one — tests/counters.test.ts
  // fails if this list and the code ever drift apart.
  const counters: Record<string, number> = {
    cards: cardId,
    card_numbers: cardNo,
    customers: SAVERS.length,
    customer_codes: SAVERS.length,
    markets: MARKETS.length,
    staff: STAFF.length,
    staff_codes: STAFF.length,
    loans: loans.length,
    loan_repayments: 1,
    expenses: expenseNo, // every expense written above, payroll included — not EXPENSES.length
    withdrawals: 0,
    remittances: remitNo,
    remittance_paybacks: paybackNo,
  };
  for (const [name, last] of Object.entries(counters)) put("counters", name, { last });

  let batch = db.batch();
  let pending = 0;
  for (const [collection, id, document] of writes) {
    batch.set(db.collection(collection).doc(id), document);
    pending += 1;
    if (pending === 400) {
      await batch.commit();
      batch = db.batch();
      pending = 0;
    }
  }
  if (pending > 0) await batch.commit();
  return `Cleared ${cleared} documents, seeded ${writes.length}: ${SAVERS.length} savers, ${cardId} cards, as at ${asOf}.`;
}
