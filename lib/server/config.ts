import "server-only";
import { rolePermissions, settings } from "./data/refs";

/** The settings table. Values are strings; some are deliberately placeholders. */
export async function allSettings(): Promise<Record<string, string>> {
  const found = await settings().get();
  return Object.fromEntries(found.docs.map((doc) => [doc.id, String(doc.data().value)]));
}

async function numberSetting(key: string, fallback: number): Promise<number> {
  const value = (await settings().doc(key).get()).data()?.value;
  const number = Number(value);
  return value === undefined || value.trim() === "" || !Number.isFinite(number) ? fallback : number;
}

const intSetting = async (key: string, fallback: number) => Math.trunc(await numberSetting(key, fallback));

/** Boxes on a card. Snapshotted onto each card at opening, so a change never reshapes one. */
export const cycleDays = () => intSetting("cycle_days", 31);

/** The smallest daily amount a card can be opened with. */
export const minDailyAmount = () => intSetting("min_daily_amount", 200);

/** How long a saver waits between asking for their money and being paid. */
export const withdrawalNoticeDays = () => intSetting("withdrawal_notice_days", 2);

/**
 * Loan rates, flat for the whole term, priced by repayment frequency rather than loan kind —
 * the owner's own rule: weekly repayment is 6%, monthly is 8%. Snapshotted onto a loan when it
 * is created.
 */
export const weeklyRate = () => numberSetting("weekly_rate", 6);
export const monthlyRate = () => numberSetting("monthly_rate", 8);

/** What one SMS unit costs. Nothing is actually sent yet — see smsEstimate() in finance.ts. */
export const smsUnitCost = () => intSetting("sms_unit_cost", 4);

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
