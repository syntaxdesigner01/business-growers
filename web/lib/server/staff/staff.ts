import "server-only";
import type { DocumentSnapshot, Timestamp } from "firebase-admin/firestore";
import type { Role } from "../auth/types";
import { db } from "../db";
import { lagosDateTime } from "../time";

export type StaffStatus = "pending" | "active" | "on_leave" | "suspended";

/** staff/{id} */
export interface Staff {
  id: number;
  staffCode: string;
  fullName: string;
  phone: string;
  email: string; // always lower case
  role: Role;
  marketId: number | null;
  marketName: string | null;
  dailyTarget: number;
  status: StaffStatus;
  passwordHash: string | null; // admins
  pinHash: string | null; // collectors
  lastLoginAt: Timestamp | null;
  deletedAt: Timestamp | null;
}

export const staffRef = (id: number) => db().collection("staff").doc(String(id));

function read(snapshot: DocumentSnapshot): Staff | null {
  const staff = snapshot.data() as Staff | undefined;
  return staff && !staff.deletedAt ? staff : null;
}

export async function findStaff(id: number): Promise<Staff | null> {
  if (!Number.isSafeInteger(id) || id < 1) return null;
  return read(await staffRef(id).get());
}

export async function findStaffByEmail(email: string): Promise<Staff | null> {
  const found = await db().collection("staff").where("email", "==", email.trim().toLowerCase()).limit(1).get();
  return found.empty ? null : read(found.docs[0]);
}

/** What the browser may see. Never the hashes. */
export function publicStaff(staff: Staff) {
  return {
    id: staff.id,
    code: staff.staffCode,
    name: staff.fullName,
    role: staff.role,
    email: staff.email,
    phone: staff.phone,
    market: staff.marketName,
    market_id: staff.marketId,
    target: staff.dailyTarget,
    is_super: staff.role === "super_admin",
    last_login: staff.lastLoginAt ? lagosDateTime(staff.lastLoginAt.toDate()) : null,
  };
}
