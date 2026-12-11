// What each Firestore collection holds. Dates are Lagos text (see ../time.ts), money is
// whole naira, and ids are numbers so the screens keep working unchanged.
import type { Role } from "../auth/types";

export type StaffStatus = "pending" | "active" | "on_leave" | "suspended";
export type CustomerStatus = "pending" | "active" | "paused" | "closed" | "declined";
export type GroupStatus = "pending" | "active" | "paused" | "closed";
export type AccountStatus = "pending" | "active" | "matured" | "closed" | "rolled_over" | "cancelled";
export type PostingStatus = "pending" | "approved" | "reversed";
export type WithdrawalStatus = "pending" | "approved" | "declined" | "paid";
export type RemittanceStatus = "pending" | "confirmed" | "short" | "disputed";
export type LoanStatus = "draft" | "pending" | "approved" | "declined" | "active" | "repaid" | "defaulted";
export type Method = "cash" | "transfer";
export type Channel = "collector" | "office" | "transfer";
export type MessageChannel = "sms" | "whatsapp" | "in_app";
export type GroupRole = "member" | "chair" | "secretary" | "treasurer";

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
  phone: string;
  email: string; // always lower case
  role: Role;
  marketId: number | null;
  dailyTarget: number;
  status: StaffStatus;
  passwordHash: string | null; // admins
  pinHash: string | null; // collectors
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
  phone: string;
  email: string | null;
  marketId: number;
  stall: string | null;
  trade: string | null;
  collectorId: number | null;
  status: CustomerStatus;
  requestedBy: number | null;
  approvedBy: number | null;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** Newest posting that still stands, so a round need not read every posting. */
  lastPostedAt: string | null;
}

export interface Membership {
  role: GroupRole;
  joinedOn: string;
  leftOn: string | null;
  addedBy: number | null;
}

/** saving_groups/{id}. The roster lives on the group, keyed by customer id. */
export interface Group {
  id: number;
  code: string;
  name: string;
  kind: "corporate" | "association";
  marketId: number | null;
  contactName: string | null;
  contactPhone: string | null;
  collectorId: number | null;
  status: GroupStatus;
  approvedBy: number | null;
  approvedAt: string | null;
  createdAt: string;
  members: Record<string, Membership>;
}

export interface ProductTerm {
  termMonths: number;
  ratePct: number;
  label: string;
  sortOrder: number;
}

/** products/{id}. Terms and rates are the agreement and are never edited. */
export interface Product {
  id: number;
  code: string;
  name: string;
  family: "savings" | "deposit" | "credit" | "items";
  holder: "individual" | "group" | "both";
  requiresTerm: boolean;
  hasTarget: boolean;
  withdrawAtWill: boolean;
  allowRollover: boolean;
  blurb: string | null;
  sortOrder: number;
  active: boolean;
  terms: ProductTerm[];
}

/** packages/{id}: the food basket catalogue. */
export interface Package {
  id: number;
  name: string;
  dailyAmount: number;
  daysTotal: number;
  active: boolean;
  items: { id: number; item: string; quantity: string }[];
}

/** accounts/{id}: what a saver or a group actually holds. */
export interface Account {
  id: number;
  accountNo: string;
  productId: number;
  customerId: number | null;
  groupId: number | null;
  packageId: number | null;
  termMonths: number;
  ratePct: number;
  targetAmount: number | null;
  principal: number;
  balance: number;
  interestPaid: number;
  openedOn: string;
  maturesOn: string | null;
  status: AccountStatus;
  rolledFromAccountId: number | null;
  collectorId: number | null;
  note: string | null;
  createdBy: number | null;
  closedAt: string | null;
  closedBy: number | null;
  createdAt: string;
  updatedAt: string;
  lastPaidAt: string | null;
}

/** postings/{reference}, so a re-sent offline posting lands on the same document. */
export interface Posting {
  id: number;
  reference: string;
  accountId: number;
  productId: number;
  customerId: number | null;
  groupId: number | null;
  collectorId: number;
  amount: number;
  method: Method;
  channel: Channel;
  postedAt: string;
  postedDay: string;
  syncedAt: string | null;
  status: PostingStatus;
  approvedBy: number | null;
  note: string | null;
}

/** withdrawals/{id} */
export interface Withdrawal {
  id: number;
  reference: string;
  accountId: number | null;
  customerId: number | null;
  groupId: number | null;
  kind: "maturity" | "at_will" | "early" | "basket_cash_out" | "group_share";
  amount: number;
  interestAmount: number;
  method: Method;
  bankName: string | null;
  bankAccountNo: string | null;
  requestedBy: number | null;
  status: WithdrawalStatus;
  noticeAt: string | null;
  payableFrom: string | null;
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
  productId: number;
  customerId: number | null;
  groupId: number | null;
  amount: number;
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
  confirmedBy: number | null;
  confirmedAt: string | null;
  note: string | null;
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

/** audit_log/{id} */
export interface AuditEntry {
  id: number;
  staffId: number | null;
  action: string;
  subject: string;
  details: unknown;
  createdAt: string;
}
