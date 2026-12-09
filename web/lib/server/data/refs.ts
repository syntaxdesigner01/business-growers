import "server-only";
import type { CollectionReference, DocumentReference } from "firebase-admin/firestore";
import { db } from "../db";
import type {
  Account, AuditEntry, Customer, Group, KycRecord, Loan, Market, Message, Package, Posting, Product, Remittance,
  Staff, Withdrawal,
} from "./types";

const collection = <T>(name: string) => () => db().collection(name) as CollectionReference<T>;

export const markets = collection<Market>("markets");
export const staff = collection<Staff>("staff");
export const staffKyc = collection<KycRecord>("staff_kyc");
export const customers = collection<Customer>("customers");
export const customerKyc = collection<KycRecord>("customer_kyc");
export const groups = collection<Group>("saving_groups");
export const products = collection<Product>("products");
export const packages = collection<Package>("packages");
export const accounts = collection<Account>("accounts");
export const postings = collection<Posting>("postings");
export const withdrawals = collection<Withdrawal>("withdrawals");
export const loans = collection<Loan>("loans");
export const remittances = collection<Remittance>("remittances");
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
