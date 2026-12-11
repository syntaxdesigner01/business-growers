import "server-only";
import { rolePermissions, settings } from "./data/refs";

/** The settings table. Values are strings; some are deliberately placeholders. */
export async function allSettings(): Promise<Record<string, string>> {
  const found = await settings().get();
  return Object.fromEntries(found.docs.map((doc) => [doc.id, String(doc.data().value)]));
}

async function intSetting(key: string, fallback: number): Promise<number> {
  const value = (await settings().doc(key).get()).data()?.value;
  const number = Number(value);
  return value === undefined || value.trim() === "" || !Number.isFinite(number) ? fallback : Math.trunc(number);
}

/** How long a saver waits between asking for their money and being paid. */
export const withdrawalNoticeHours = () => intSetting("withdrawal_notice_hours", 48);

/** Smallest amount an account can be opened with. Zero unless the client sets one. */
export const minOpeningAmount = () => intSetting("min_opening_amount", 0);

/** role → permission → allowed, as the Roles & permissions screen draws it. */
export async function permissionMatrix(): Promise<Record<string, Record<string, boolean>>> {
  const found = await rolePermissions().get();
  return Object.fromEntries(
    found.docs.map((doc) => [
      doc.id,
      Object.fromEntries(Object.entries(doc.data()).sort(([a], [b]) => a.localeCompare(b))),
    ]),
  );
}

/** The 36 states plus the FCT — the only values the state dropdown accepts. */
export const STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno",
  "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "Federal Capital Territory",
  "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos",
  "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto",
  "Taraba", "Yobe", "Zamfara",
];

export function normalisePhone(phone: string): string {
  const digits = phone.replace(/\D+/g, "");
  return digits.startsWith("234") ? `0${digits.slice(3)}` : digits;
}
