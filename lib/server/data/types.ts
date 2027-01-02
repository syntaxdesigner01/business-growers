// What each Firestore collection holds. Dates are Lagos text (see ../time.ts), money is
// whole naira, and ids are numbers so the screens keep working unchanged.
import type { Role } from "../auth/types";

export type StaffStatus = "pending" | "active" | "on_leave" | "suspended";
export type CustomerStatus = "pending" | "active" | "paused" | "closed" | "declined";
export type CardStatus = "active" | "completed" | "closed" | "cancelled";
/**
 * A posting is declined when the money never came, and reversed when an approved one is taken
 * back off the card. Both leave the boxes empty, but they are different events and the ledger
 * must not call one the other. Neither is ever deleted.
 */
export type PostingStatus = "pending" | "approved" | "declined" | "reversed";

/** Whether a posting still counts towards a card, a round or a total. */
export const stands = (status: PostingStatus) => status === "pending" || status === "approved";
export type WithdrawalStatus = "pending" | "approved" | "declined" | "paid";
/**
 * Three values, and a shortfall is not one of them: a shortfall is a number. `approved` and
 * `disputed` are the office's call once it has counted; `pending` means nobody has yet.
 */
export type RemittanceStatus = "pending" | "approved" | "disputed";
/** What a document written before the count existed may still say. Folded on read. */
export type LegacyRemittanceStatus = "confirmed" | "short";
export type LoanStatus = "draft" | "pending" | "approved" | "declined" | "active" | "repaid" | "defaulted";
export type Method = "cash" | "transfer";
export type Channel = "collector" | "office" | "transfer";
export type MessageChannel = "sms" | "whatsapp" | "in_app";
export type LoanKind = "micro_credit" | "business_goal";

/**
 * How a loan is paid back — the owner's own rule from the call: a weekly repayment is priced at
 * one rate, a monthly one at another. This is independent of `LoanKind`, which still only
 * decides what the KYC form asks for.
 */
export type RepaymentFrequency = "weekly" | "monthly";

/** markets/{id} */
export interface Market {
  id: number;
  name: string;
  lga: string | null;
  state: string;
}

/** staff/{id} */
export interface Staff {
  id: number;
  staffCode: string;
  fullName: string;
  /** The name in its three parts. Absent on a record made before names were split. */
  firstName?: string | null;
  middleName?: string | null;
  surname?: string | null;
  phone: string;
  email: string; // always lower case
  role: Role;
  marketId: number | null;
  dailyTarget: number;
  /**
   * What this person is paid a month, set in Settings → Staff management. Null means they are
   * not on the payroll. Changing it applies from the next month: a month already paid keeps the
   * figure it was paid at, which is why salary_payments stores the amount rather than looking
   * it up again.
   */
  monthlySalary: number | null;
  status: StaffStatus;
  passwordHash: string | null; // every role signs in with a password, set by the staff member
  lastLoginAt: string | null;
  createdAt: string;
  deletedAt: string | null;
}

/** staff_kyc/{staffId} and customer_kyc/{customerId}, in the shape the screens read. */
export type KycRecord = Record<string, string | number | null>;

/** customers/{id} */
export interface Customer {
  id: number;
  code: string;
  fullName: string;
  /** The name in its three parts. Absent on a record made before names were split. */
  firstName?: string | null;
  middleName?: string | null;
  surname?: string | null;
  /** What collectors actually call them — "Mama Nkechi", "Wanyoba" — dealing with local people. */
  nickname: string | null;
  phone: string;
  email: string | null;
  marketId: number;
  stall: string | null;
  trade: string | null;
  collectorId: number | null;
  status: CustomerStatus;
  requestedBy: number | null;
  /**
   * The idempotency key a collector's device made before sending, so re-sending a queued
   * request returns the saver already created rather than making a second one. Null for a
   * record the office typed in itself, which never leaves the building unsent.
   */
  requestRef: string | null;
  approvedBy: number | null;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** Newest posting that still stands, so a round need not read every posting. */
  lastPostedAt: string | null;
}

/**
 * cards/{id}: one saver's contribution card. A card is `cycleDays` boxes at a fixed daily
 * amount; filling the last box completes it, takes the co-op's day and rolls into a new one.
 * See context.md §The card. The arithmetic lives in lib/server/cards.ts.
 */
export interface Card {
  id: number;
  cardNo: string;
  customerId: number;
  dailyAmount: number;
  /** Snapshotted at opening, so changing the setting never reshapes a running card. */
  cycleDays: number;
  /** Boxes filled. Moves on posting approval only. */
  daysPaid: number;
  /** Paid out so far from this card, by part or in full. */
  withdrawnAmount: number;
  commissionAmount: number;
  commissionTakenAt: string | null;
  status: CardStatus;
  openedOn: string;
  completedOn: string | null;
  rolledFromCardId: number | null;
  rolledToCardId: number | null;
  collectorId: number | null;
  note: string | null;
  createdBy: number | null;
  closedAt: string | null;
  closedBy: number | null;
  createdAt: string;
  updatedAt: string;
  lastPaidAt: string | null;
}

/**
 * commissions/{cardId}: the day the co-op kept, one row per card. The card id is the document
 * id, so a card can never be charged twice — a second attempt fails the write.
 */
export interface Commission {
  cardId: number;
  customerId: number;
  collectorId: number | null;
  dailyAmount: number;
  daysPaid: number;
  amount: number;
  reason: "cycle_complete" | "withdrawal";
  withdrawalId: number | null;
  takenAt: string;
  takenBy: number | null;
}

/** postings/{reference}, so a re-sent offline posting lands on the same document. */
export interface Posting {
  id: number;
  reference: string;
  cardId: number;
  customerId: number;
  collectorId: number;
  /** Boxes this posting fills, at least 1. */
  days: number;
  /** The card's daily amount at the time, so amount === days * dailyAmount is checkable here. */
  dailyAmount: number;
  /** Worked out by the server from days; never taken from the device. */
  amount: number;
  method: Method;
  channel: Channel;
  postedAt: string;
  postedDay: string;
  syncedAt: string | null;
  status: PostingStatus;
  approvedBy: number | null;
  /**
   * When it was declined or reversed. Without this a collection declined a month after it was
   * taken cannot be dated, so a period that was already reported silently restates itself.
   * Null while it is pending or approved, and on every row written before this field existed.
   */
  decidedAt: string | null;
  note: string | null;
  /**
   * A flag is a note for a second look, not a verdict — it never changes `status`. Null until
   * someone flags it; `flagNote` stays even if the posting is later approved, declined, or
   * reversed, since flagging and deciding are two different questions.
   */
  flagNote: string | null;
  flaggedBy: number | null;
  flaggedAt: string | null;
}

/** withdrawals/{id} */
export interface Withdrawal {
  id: number;
  reference: string;
  cardId: number;
  customerId: number;
  /** Whole card or part of one; a part leaves the boxes alone and the card keeps running. */
  kind: "full" | "partial";
  amount: number;
  /** The day kept when this request was made, or 0 if the card had already paid it. */
  commissionAmount: number;
  daysPaid: number;
  method: Method;
  bankName: string | null;
  bankAccountNo: string | null;
  requestedBy: number | null;
  status: WithdrawalStatus;
  noticeAt: string | null;
  payableFrom: string | null;
  /** A super admin may pay before the notice is up; who and when is kept here. */
  noticeWaivedBy: number | null;
  noticeWaivedAt: string | null;
  decidedBy: number | null;
  decidedAt: string | null;
  createdAt: string;
}

export interface Repayment {
  id: number;
  amount: number;
  collectorId: number | null;
  paidAt: string;
}

/** loans/{id} */
export interface Loan {
  id: number;
  reference: string;
  kind: LoanKind;
  customerId: number;
  amount: number;
  repaymentFrequency: RepaymentFrequency;
  /** The rate in force when the loan was created. A running loan is never re-priced. */
  interestRate: number;
  termMonths: number;
  purpose: string | null;
  itemDescription: string | null;
  itemCost: number | null;
  status: LoanStatus;
  balance: number;
  createdBy: number;
  decidedBy: number | null;
  decidedAt: string | null;
  disbursedAt: string | null;
  createdAt: string;
  kyc: KycRecord | null;
  repayments: Repayment[];
}

/** remittances/{collectorId}_{roundDate}: one hand-in per round. */
export interface Remittance {
  id: number;
  reference: string;
  collectorId: number;
  marketId: number;
  roundDate: string;
  expected: number;
  handedIn: number;
  method: Method;
  status: RemittanceStatus;
  /**
   * What the office actually counted. **Null until a person types it** — which is not the same
   * as zero, and is what stops a screen printing a verdict it worked out from arithmetic.
   */
  counted: number | null;
  countedBy: number | null;
  countedAt: string | null;
  /**
   * What the office finally gave up on. A short round is money the collector OWES, not a loss,
   * right up until someone decides otherwise — and this is that decision, with their name on it.
   * Zero on every round nobody has given up on.
   */
  writtenOff: number;
  writtenOffBy: number | null;
  writtenOffAt: string | null;
  /** @deprecated Kept so old rows still read; `count()` writes these alongside `counted*`. */
  confirmedBy: number | null;
  confirmedAt: string | null;
  note: string | null;
  /** When the collector handed in. `confirmedAt` is when the office acted, which is not the same. */
  createdAt: string;
}

/**
 * remittance_paybacks/{id}: money a collector brought back after a round came up short.
 * One row per instalment, never updated and never deleted — a correction is another row.
 */
export interface RemittancePayback {
  id: number;
  remittanceId: number;
  amount: number;
  /** Lagos date. */
  paidOn: string;
  method: Method;
  note: string | null;
  recordedBy: number;
  createdAt: string;
}

/**
 * A stored remittance as the rest of the app may assume it is. Documents written before the
 * count existed still say `confirmed` or `short`, and Firestore enforces nothing, so every read
 * folds them. `scripts/backfill-remittances.ts` is what actually rewrites them; this is the belt.
 */
export function normalise(r: Remittance): Remittance {
  const status: RemittanceStatus =
    (r.status as string) === "confirmed" ? "approved"
      : (r.status as string) === "short" ? "disputed"
        : r.status;
  // `writtenOff` post-dates the first release, so a row written before it says nothing at all.
  return { ...r, status, counted: r.counted ?? null, writtenOff: r.writtenOff ?? 0 };
}

/** messages/{id} */
export interface Message {
  id: number;
  channel: MessageChannel;
  audience: string;
  body: string;
  sentBy: number | null;
  status: "queued" | "sent" | "delivered" | "failed";
  units: number;
  createdAt: string;
}

/**
 * What the co-op spends. Until these existed there was no honest profit line — income with
 * nothing taken off it is income wearing a different name.
 */
export type ExpenseCategory =
  | "salaries" | "transport" | "rent" | "sms" | "stationery"
  | "equipment" | "bank_charges" | "written_off" | "other";

/** expenses/{id} */
export interface Expense {
  id: number;
  reference: string; // EXP-261220-7K2M9XQA
  category: ExpenseCategory;
  amount: number;
  spentAt: string; // Y-m-d
  method: Method;
  payee: string | null;
  note: string | null;
  /** Optional, and what makes a market's or a collector's own cost visible. */
  marketId: number | null;
  staffId: number | null;
  status: "recorded" | "voided";
  voidedAt: string | null;
  voidedBy: number | null;
  createdBy: number;
  createdAt: string;
}

/**
 * salary_payments/{staffId}_{month}: keyed so one person cannot be paid twice for the same
 * month — a second attempt fails the write rather than needing a check. A salary is not its own
 * kind of money event; it writes an ordinary Expense, and this row records that it happened.
 */
export interface SalaryPayment {
  staffId: number;
  month: string; // "2026-12"
  /** The figure on the staff record when it was paid. */
  expected: number;
  /** What was actually paid. Differs when someone joined mid-month, or for a bonus or advance. */
  amount: number;
  /** Required when amount !== expected, so a difference is explained rather than lost. */
  note: string | null;
  expenseId: number;
  paidAt: string;
  paidBy: number;
}

/** audit_log/{id} */
export interface AuditEntry {
  id: number;
  staffId: number | null;
  action: string;
  subject: string;
  details: unknown;
  createdAt: string;
}
