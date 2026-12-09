import "server-only";
import type { DocumentSnapshot } from "firebase-admin/firestore";
import { byId, markets, staff as collection } from "../data/refs";
import type { Staff } from "../data/types";

export type { Staff, StaffStatus } from "../data/types";

export const staffRef = (id: number) => byId(collection, id);

function read(snapshot: DocumentSnapshot): Staff | null {
  const staff = snapshot.data() as Staff | undefined;
  return staff && !staff.deletedAt ? staff : null;
}

export async function findStaff(id: number): Promise<Staff | null> {
  if (!Number.isSafeInteger(id) || id < 1) return null;
  return read(await staffRef(id).get());
}

export async function findStaffByEmail(email: string): Promise<Staff | null> {
  const found = await collection().where("email", "==", email.trim().toLowerCase()).limit(1).get();
  return found.empty ? null : read(found.docs[0]);
}

/** What the browser may see. Never the hashes. */
export async function publicStaff(staff: Staff) {
  const market = staff.marketId === null ? undefined : (await byId(markets, staff.marketId).get()).data();
  return {
    id: staff.id,
    code: staff.staffCode,
    name: staff.fullName,
    role: staff.role,
    email: staff.email,
    phone: staff.phone,
    market: market?.name ?? null,
    market_id: staff.marketId,
    target: staff.dailyTarget,
    is_super: staff.role === "super_admin",
    last_login: staff.lastLoginAt,
  };
}
