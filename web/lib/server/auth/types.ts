export const ROLES = ["super_admin", "admin", "collector"] as const;
export type Role = (typeof ROLES)[number];

/** The signed-in staff member. Savers never sign in. */
export interface Actor {
  id: number;
  role: Role;
  name: string;
}
