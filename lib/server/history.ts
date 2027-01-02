// The audit trail in plain words. One entry in, one sentence out, and no database here: the
// caller looks the names up first, so every sentence can be tested on its own.
//
// Entries are never rewritten, so the wording has to cope with every shape ever saved, and with
// a record that has gone since. A missing name makes a vaguer sentence, never an error.

export const HISTORY_KINDS = [
  "Collections", "Cards", "Customers", "Payouts", "Remittance", "Loans", "Expenses", "Staff", "Settings", "Messages", "Sign-ins",
] as const;
export type HistoryKind = (typeof HISTORY_KINDS)[number];

const KIND_OF: Record<string, HistoryKind> = {
  posting: "Collections", card: "Cards", customer: "Customers", withdrawal: "Payouts", remittance: "Remittance",
  loan: "Loans", expense: "Expenses", salary: "Expenses", staff: "Staff", settings: "Settings",
  permissions: "Settings", market: "Settings", message: "Messages", auth: "Sign-ins", impersonate: "Sign-ins",
};

export const kindOf = (action: string): HistoryKind => KIND_OF[action.split(".")[0]] ?? "Settings";

export interface HistoryEntry { action: string; subject: string; details: unknown }

/** What the sentence can be told about the record an entry points at. All of it may be missing. */
export interface HistoryNames {
  /** The saver behind the payment, card, payout or loan; or the saver themselves. */
  saver?: string | null;
  /** The member of staff an entry is about, as opposed to the one who did it. */
  person?: string | null;
  amount?: number | null;
  dailyAmount?: number | null;
  /** A card that opened by itself when the one before it filled up. */
  rolled?: boolean;
  payee?: string | null;
}

const num = (value: unknown): number | null => (typeof value === "number" && Number.isFinite(value) ? value : null);
const str = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value.trim() : null);
const days = (n: number | null) => (n === null ? "some days" : `${n} ${n === 1 ? "day" : "days"}`);
const naira = (n: number) => `₦${n.toLocaleString("en-US")}`;
const words = (value: string) => value.replace(/[_.]/g, " ");

export function describe(entry: HistoryEntry, names: HistoryNames = {}): { what: string; amount: number | null; note: string | null } {
  const isMap = typeof entry.details === "object" && entry.details !== null && !Array.isArray(entry.details);
  const d = (isMap ? entry.details : {}) as Record<string, unknown>;
  const saver = names.saver ?? str(d.name) ?? str(d.borrower) ?? "a saver";
  const person = names.person ?? str(d.name) ?? str(d.viewed) ?? str(d.code) ?? "a staff member";
  const amount = num(d.amount) ?? names.amount ?? null;
  const say = (what: string, money: number | null = null, note: string | null = str(d.note) ?? str(d.reason)) => ({
    what: what[0].toUpperCase() + what.slice(1),
    amount: money === 0 ? null : money,
    note,
  });

  switch (entry.action) {
    case "posting.create": return say(`${saver} paid for ${days(num(d.days))}`, amount);
    case "posting.approve": return say(`Payment from ${saver} approved`, amount);
    case "posting.decline": return say(`Payment from ${saver} declined`, amount);
    case "posting.reverse": return say(`Payment from ${saver} reversed`, amount);
    case "posting.restore": return say(`Payment from ${saver} put back`, amount);
    case "posting.flag": return say(`Payment from ${saver} flagged for a second look`, amount);
    case "posting.amend": {
      const was = (d.was ?? {}) as Record<string, unknown>;
      const now = (d.now ?? {}) as Record<string, unknown>;
      return say(`Payment from ${saver} corrected from ${days(num(was.days))} to ${days(num(now.days))}`, num(now.amount));
    }

    case "card.open": {
      const daily = num(d.daily_amount) ?? names.dailyAmount ?? null;
      return say(`${names.rolled ? "Next card" : "Card"} opened for ${saver}${daily === null ? "" : ` at ${naira(daily)} a day`}`);
    }
    case "card.complete": return say(`${saver}’s card is complete`, num(d.payable));
    case "card.commission": return say(`Co-op’s day kept from ${saver}’s card`, amount, null);
    case "card.cancel": return say(`Empty card removed for ${saver}`);
    case "card.update": return say(`${saver}’s card details changed`);

    case "customer.request": return say(`${saver} sent in for verification`);
    case "customer.create": return say(`${saver} added as a customer`);
    case "customer.verify": return say(`${saver} verified`);
    case "customer.decline": return say(`Request for ${saver} declined`);
    case "customer.kyc": return say(`ID details saved for ${saver}`);
    case "customer.update": return say(`${saver}’s details changed`);
    case "customer.status": {
      const to: Record<string, string> = { active: "made active again", paused: "paused", closed: "closed" };
      return say(`${saver}’s account ${to[String(d.status)] ?? "changed"}`);
    }

    case "withdrawal.request": return say(`Withdrawal requested for ${saver}`, amount);
    case "withdrawal.approved": return say(`Withdrawal approved for ${saver}`, amount, d.notice_waived ? "Notice waived" : null);
    case "withdrawal.declined":
    case "withdrawal.rejected": return say(`Withdrawal declined for ${saver}`, amount);
    case "withdrawal.reopen": return say(`Withdrawal for ${saver} reopened`, amount);
    case "withdrawal.pay": return say(`Withdrawal paid to ${saver}`, amount);

    case "remittance.hand_in": return say(`${person} handed in cash`, num(d.handed_in));
    case "remittance.approved": return say(`${person}’s cash counted and approved`, num(d.counted));
    case "remittance.disputed": return say(`${person}’s cash counted and disputed`, num(d.counted));
    case "remittance.payback": return say(`${person} paid back a shortfall`, amount);
    case "remittance.reconciled": return say(`${person}’s round fully settled`, num(d.expected));
    case "remittance.write_off": return say(`${person}’s shortfall written off`, num(d.written_off));

    case "loan.create": return say(`Loan requested for ${saver}`, amount);
    case "loan.kyc": return say(`Loan details saved for ${saver}`);
    case "loan.approve": return say(`Loan approved for ${saver}`, amount);
    case "loan.decline": return say(`Loan declined for ${saver}`, amount);
    case "loan.disburse": return say(`Loan paid out to ${saver}`, amount);
    case "loan.repayment": return say(`${saver} made a loan repayment`, amount);

    case "expense.record": return say(`Expense recorded: ${names.payee ?? words(str(d.category) ?? "other")}`, amount);
    case "expense.void": return say(`Expense cancelled${names.payee ? `: ${names.payee}` : ""}`, amount);
    case "salary.pay": return say(`Salary paid to ${person}${str(d.month) ? ` for ${str(d.month)}` : ""}`, amount);

    case "staff.create": return say(`${person} added as ${words(str(d.role) ?? "staff")}`);
    case "staff.activate": return say(`${person}’s account activated`);
    case "staff.update": return say(`${person}’s details changed`);
    case "staff.status": return say(`${person}’s account set to ${words(str(d.status) ?? "a new status")}`);
    case "staff.reassign_round":
      return say(`${str(d.from) ?? person}’s round ${str(d.to) ? `given to ${str(d.to)}` : "left unassigned"}`);
    case "staff.offboard": return say(`${person} removed from staff`);
    case "staff.delete": return say(`Staff account ${str(d.code) ?? person} deleted`);
    case "staff.reset_password": return say(`Password changed for ${person}`);

    case "market.create": return say(`Market added: ${str(d.name) ?? "unnamed"}`);
    case "market.delete": return say(`Market removed: ${str(d.name) ?? "unnamed"}`);
    case "settings.update": return say("Settings changed", null,
      Array.isArray(entry.details) ? entry.details.map((key) => words(String(key))).join(", ") : null);
    case "permissions.update": return say("Roles and permissions changed");
    case "message.queue": return say("Message queued");

    case "auth.login": return say(`${person} signed in`);
    case "auth.logout": return say(`${person} signed out`);
    case "impersonate.start": return say(`Started viewing ${person}’s app`);
    case "impersonate.stop": return say(`Stopped viewing ${person}’s app`);

    // Something new that nobody has worded yet still shows, rather than going missing.
    default: return say(words(entry.action), amount);
  }
}

/** Where a page ends: the time and id of the last entry looked at. */
export interface Cursor { at: string; id: string }
const CURSOR = /^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\|(\d{1,20})$/;
export const writeCursor = (c: Cursor) => `${c.at}|${c.id}`;
export function readCursor(value: string | null): Cursor | null {
  const match = value ? CURSOR.exec(value) : null;
  return match ? { at: match[1], id: match[2] } : null;
}

/**
 * One page, newest first. Filters are applied while reading rather than in the browser, so a
 * search covers the whole record and not only what happens to be on screen.
 *
 * A page runs on to the end of its day, so a day's heading never counts half of it. The one
 * exception is a rare match: after `scan` entries it stops wherever it is (`split`) and the
 * office can carry on from there.
 */
export async function collectPage<T extends Cursor, R>(
  start: Cursor | null,
  read: (after: Cursor | null, limit: number) => Promise<T[]>,
  shape: (batch: T[]) => Promise<(R | null)[]>,
  { page = 60, batch = 200, scan = 2000 } = {},
): Promise<{ rows: R[]; next: Cursor | null; split: boolean }> {
  const rows: R[] = [];
  let last = start;
  let day: string | null = null;
  for (let seen = 0; seen < scan; seen += batch) {
    const found = await read(last, batch);
    const shaped = await shape(found);
    for (let i = 0; i < found.length; i++) {
      const on = found[i].at.slice(0, 10);
      if (rows.length >= page && on !== day) return { rows, next: last, split: false };
      const row = shaped[i];
      if (row !== null) rows.push(row);
      last = { at: found[i].at, id: found[i].id };
      day = on;
    }
    if (found.length < batch) return { rows, next: null, split: false };
  }
  return { rows, next: last, split: true };
}
