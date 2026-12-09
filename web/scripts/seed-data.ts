// What the demo database holds. Phase 2 needs the people who sign in; Phase 3 adds savers,
// accounts and the rest. The password and PIN hashes are PHP's own, from database/seed.sql.
import type { Firestore } from "firebase-admin/firestore";

const SUPER = "$2y$12$eNf4LTGqR86CwrlP9V0YAOKEsWPJ/UoNLElNnTCRW1x/5v7KRCKv6"; // super12345
const ADMIN = "$2y$12$Oe/6lza7D3RiY1FWGD5NsutbUYWbLt2tEh/cKpo9zxbUKbr3cXW2O"; // admin12345
const PIN = "$2y$12$VPY.pY3ksrxCgTmuImLwuOBCEGyZr6rHXLTM4UjHFjF2FAm40IB2u"; // 1234

const markets = [
  ["Balogun Market", "Lagos Island"],
  ["Oyingbo Market", "Lagos Mainland"],
  ["Mile 12 Market", "Kosofe"],
  ["Ojuwoye Market", "Mushin"],
  ["Ladipo Market", "Mushin"],
  ["Idumota Market", "Lagos Island"],
].map(([name, lga], i) => ({ id: i + 1, name, lga, state: "Lagos" }));

const people = [
  ["Admin Super", "superadmin", "super_admin", null, 0, "active"],
  ["Oluwaseun Adeyemi", "admin", "admin", null, 0, "active"],
  ["Ifunanya Q. Ezieke", "ifunanya", "collector", 1, 110000, "active"],
  ["NiceZ Brad", "nicez", "collector", 2, 80000, "active"],
  ["Tunde Adewale", "tunde", "collector", 3, 90000, "active"],
  ["Chioma Okafor", "chioma", "collector", 4, 60000, "active"],
  ["Musa Bello", "musa", "collector", 5, 75000, "on_leave"],
  ["Kemi Nnamdi", "kemi", "admin", null, 0, "on_leave"],
] as const;

export async function seed(db: Firestore): Promise<string> {
  const batch = db.batch();

  for (const market of markets) batch.set(db.collection("markets").doc(String(market.id)), market);

  people.forEach(([fullName, user, role, marketId, dailyTarget, status], i) => {
    const id = i + 1;
    const email = `${user}@businessgrowers.local`;
    const phone = `0803000000${id}`;
    batch.set(db.collection("staff").doc(String(id)), {
      id,
      staffCode: `BG-S-${String(id).padStart(4, "0")}`,
      fullName,
      phone,
      email,
      role,
      marketId,
      marketName: markets.find((m) => m.id === marketId)?.name ?? null,
      dailyTarget,
      status,
      passwordHash: role === "super_admin" ? SUPER : role === "admin" ? ADMIN : null,
      pinHash: role === "collector" ? PIN : null,
      lastLoginAt: null,
      deletedAt: null,
    });
    batch.set(db.collection("uniques").doc(`staff-email:${email}`), { staffId: id });
    batch.set(db.collection("uniques").doc(`staff-phone:${phone}`), { staffId: id });
  });

  const allow = (names: string[], denied: string[] = []) =>
    Object.fromEntries([...names.map((n) => [n, true]), ...denied.map((n) => [n, false])]);

  batch.set(db.collection("role_permissions").doc("super_admin"), allow([
    "manage_staff", "approve_withdrawals", "approve_loans", "edit_settings", "approve_postings",
    "confirm_remittance", "verify_savers", "send_messages", "manage_products", "manage_groups", "open_accounts",
  ]));
  batch.set(db.collection("role_permissions").doc("admin"), allow(
    ["approve_withdrawals", "approve_postings", "confirm_remittance", "verify_savers", "send_messages", "manage_groups", "open_accounts"],
    ["manage_staff", "approve_loans", "edit_settings", "manage_products"],
  ));
  batch.set(db.collection("role_permissions").doc("collector"), allow(
    ["post_collections", "request_new_saver", "hand_in_cash"],
    ["manage_products", "manage_groups", "open_accounts"],
  ));

  const settings: Record<string, string> = {
    company_name: "Business Growers Thrift & Credit Co-op",
    withdrawal_notice_hours: "48",
    sms_unit_cost: "4",
    min_opening_amount: "0",
    currency: "NGN",
    office_address: "[Office address]",
    office_phone: "[Phone number]",
    office_email: "[email address]",
  };
  for (const [key, value] of Object.entries(settings)) batch.set(db.collection("settings").doc(key), { value });

  batch.set(db.collection("counters").doc("staff"), { last: people.length });
  batch.set(db.collection("counters").doc("markets"), { last: markets.length });

  await batch.commit();
  return `Seeded ${people.length} staff, ${markets.length} markets, permissions and settings.`;
}
