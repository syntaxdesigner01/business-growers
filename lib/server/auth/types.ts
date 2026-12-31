export const ROLES = [
  "super_admin", "admin", "manager", "accountant", "cashier", "secretary", "collector",
] as const;
export type Role = (typeof ROLES)[number];

/** The signed-in staff member. Savers never sign in. */
export interface Actor {
  id: number;
  role: Role;
  name: string;
  /**
   * Who is really driving, while a super admin views someone else's app. Absent for everybody
   * else, which is exactly what makes "is this a view?" one check in one place.
   */
  impersonator?: { id: number; role: Role; name: string };
}
