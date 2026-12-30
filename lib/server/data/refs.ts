import "server-only";
import type { CollectionReference, DocumentReference } from "firebase-admin/firestore";
import { db } from "../db";
import type {
  AuditEntry, Card, Commission, Customer, Expense, KycRecord, Loan, Market, Message, Posting,
  Remittance, RemittancePayback, SalaryPayment, Staff, Withdrawal,
} from "./types";

const collection = <T>(name: string) => () => db().collection(name) as CollectionReference<T>;

export const markets = collection<Market>("markets");
export const staff = collection<Staff>("staff");
export const staffKyc = collection<KycRecord>("staff_kyc");
export const customers = collection<Customer>("customers");
export const customerKyc = collection<KycRecord>("customer_kyc");
export const cards = collection<Card>("cards");
/** commissions/{cardId}: keyed by the card, so a card can only ever be charged once. */
export const commissions = collection<Commission>("commissions");
export const postings = collection<Posting>("postings");
export const withdrawals = collection<Withdrawal>("withdrawals");
export const loans = collection<Loan>("loans");
export const remittances = collection<Remittance>("remittances");
/** remittance_paybacks/{id}: one row per instalment of money returned after a short round. */
export const remittancePaybacks = collection<RemittancePayback>("remittance_paybacks");
export const expenses = collection<Expense>("expenses");
/** salary_payments/{staffId}_{month}: keyed so a month can only be paid once per person. */
export const salaryPayments = collection<SalaryPayment>("salary_payments");
export const salaryKey = (staffId: number, month: string) => `${staffId}_${month}`;
export const messages = collection<Message>("messages");
export const auditLog = collection<AuditEntry>("audit_log");
export const settings = collection<{ value: string }>("settings");
export const rolePermissions = collection<Record<string, boolean>>("role_permissions");

/** counters/{name}: the last number handed out in a sequence. */
export const sequence = (name: string) => db().collection("counters").doc(name) as DocumentReference<{ last: number }>;

/** A document by its numeric id. */
export const byId = <T>(of: () => CollectionReference<T>, id: number): DocumentReference<T> => of().doc(String(id));

/** uniques/{key}: created in the same transaction as the record, so a value is taken once. */
export const unique = (kind: string, value: string) =>
  db().collection("uniques").doc(`${kind}:${encodeURIComponent(value.trim().toLowerCase())}`);
