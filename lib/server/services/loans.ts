import "server-only";
import { HttpError } from "../api/errors";
import { monthlyRate, STATES, weeklyRate } from "../config";
import * as refs from "../data/refs";
import type { KycRecord, Loan, LoanKind, RepaymentFrequency } from "../data/types";
import { transaction, type Tx } from "../data/tx";
import { reference } from "../ids";
import { flat } from "../interest";
import { isDate, now } from "../time";
import { isId, mustExist, requiredText, text, whole } from "../validate";

// Credit: the two ways money goes out to a member.
//  - Micro credit: a loan to a saver.
//  - Business goal: the co-op buys the commodity and the member repays it.
// Either kind is priced by how it is repaid, not by which kind it is: a weekly repayment is 6%
// flat, a monthly one is 8%. The rate is never typed into the form. It comes from settings, and
// is copied onto the loan when it is created, so changing the setting never re-prices a loan
// that is already running.

const { byId } = refs;

const KYC_TEXT = {
  how_heard: 160,
  home_address: 255,
  state_of_residence: 60,
  next_of_kin_name: 120,
  next_of_kin_phone: 20,
  id_number: 40,
  bvn: 11,
  business_name: 120,
  business_address: 255,
  guarantor_name: 120,
  guarantor_phone: 20,
  guarantor_address: 255,
  guarantor_relation: 60,
} as const;

const ID_TYPES = ["nin", "voters_card", "drivers_licence", "passport"];
const GENDERS = ["female", "male"];

const blankKyc = (loanId: number): KycRecord => ({
  loan_id: loanId,
  how_heard: null,
  date_of_birth: null,
  gender: null,
  home_address: null,
  state_of_residence: null,
  next_of_kin_name: null,
  next_of_kin_phone: null,
  id_type: null,
  id_number: null,
  bvn: null,
  business_name: null,
  business_address: null,
  monthly_income: null,
  guarantor_name: null,
  guarantor_phone: null,
  guarantor_address: null,
  guarantor_relation: null,
  consent_given: 0,
  consent_at: null,
});

function choice(value: unknown, allowed: string[]): string | null {
  const chosen = text(value, 40);
  if (chosen !== null && !allowed.includes(chosen)) {
    throw HttpError.badRequest("That could not be saved. Check the details and try again.");
  }
  return chosen;
}

/** The parts of the form that were sent, checked. A part left out stays as it was. */
function readKyc(input: Readonly<Record<string, unknown>>): KycRecord {
  const result: KycRecord = {};
  const sent = (key: string) => Object.hasOwn(input, key) && input[key] !== undefined;

  for (const [key, max] of Object.entries(KYC_TEXT)) {
    if (sent(key)) result[key] = text(input[key], max);
  }
  if (sent("date_of_birth")) {
    const date = text(input.date_of_birth, 10);
    if (date !== null && !isDate(date)) throw HttpError.badRequest("That date of birth is not a date.");
    result.date_of_birth = date;
  }
  if (sent("gender")) result.gender = choice(input.gender, GENDERS);
  if (sent("id_type")) result.id_type = choice(input.id_type, ID_TYPES);
  if (sent("monthly_income")) result.monthly_income = whole(input.monthly_income);

  if (result.state_of_residence && !STATES.includes(String(result.state_of_residence))) {
    throw HttpError.badRequest("Pick a Nigerian state from the list.");
  }
  if (result.bvn && !/^\d{11}$/.test(String(result.bvn))) throw HttpError.badRequest("A BVN is 11 digits.");

  const consent = input.consent_given;
  if (consent !== undefined && consent !== null) {
    const given = Boolean(consent) && consent !== "0";
    result.consent_given = given ? 1 : 0;
    result.consent_at = given ? now() : null;
  }
  return result;
}

const KINDS: Record<LoanKind, string> = { micro_credit: "Micro credit", business_goal: "Business goal" };

/** Which of the two this is. Anything else is not something the co-op lends on. */
function kindOf(value: unknown): LoanKind {
  const kind = String(value ?? "");
  if (!Object.hasOwn(KINDS, kind)) throw HttpError.badRequest("Choose micro credit or business goal.");
  return kind as LoanKind;
}

/** Which of the two this is. Anything else is not a way this co-op repays a loan. */
function frequencyOf(value: unknown): RepaymentFrequency {
  const frequency = String(value ?? "");
  if (frequency !== "weekly" && frequency !== "monthly") {
    throw HttpError.badRequest("Choose weekly or monthly repayment.");
  }
  return frequency;
}

/** The rate in force today. Read before the transaction: settings are not part of it. */
const rateFor = (frequency: RepaymentFrequency) => (frequency === "monthly" ? monthlyRate() : weeklyRate());

/** A loan goes to one active saver. */
async function checkBorrower(tx: Tx, customerId: number) {
  const customer = isId(customerId) ? await tx.get(byId(refs.customers, customerId)) : null;
  if (!customer) throw HttpError.notFound("That saver does not exist.");
  if (customer.status !== "active") throw HttpError.badRequest("Only an active saver can apply for a loan.");
  return customer.fullName;
}

export interface NewLoan {
  kind: unknown;
  repaymentFrequency: unknown;
  customerId: number;
  amount: number;
  termMonths: number;
  purpose: string | null;
  itemDescription: string | null;
  itemCost: number | null;
  status: "draft" | "pending";
  kyc: Readonly<Record<string, unknown>>;
}

export async function createLoan(data: NewLoan, actorId: number) {
  const kyc = readKyc(data.kyc);
  if (data.termMonths > 255) throw HttpError.badRequest("That term is too long.");
  const kind = kindOf(data.kind);
  const repaymentFrequency = frequencyOf(data.repaymentFrequency);
  const rate = await rateFor(repaymentFrequency);

  return transaction(async (tx) => {
    const borrower = await checkBorrower(tx, data.customerId);

    const id = await tx.next("loans");
    const ref = reference("LN");
    tx.create(byId(refs.loans, id), {
      id,
      reference: ref,
      kind,
      customerId: data.customerId,
      amount: data.amount,
      repaymentFrequency,
      interestRate: rate,
      termMonths: data.termMonths,
      purpose: text(data.purpose),
      itemDescription: text(data.itemDescription),
      itemCost: whole(data.itemCost),
      // A draft is a half-filled form; 'pending' sends it to approval.
      status: data.status,
      balance: 0,
      createdBy: actorId,
      decidedBy: null,
      decidedAt: null,
      disbursedAt: null,
      createdAt: now(),
      kyc: { ...blankKyc(id), ...kyc },
      repayments: [],
    });
    tx.audit(actorId, "loan.create", `loan:${id}`, {
      reference: ref,
      kind,
      repaymentFrequency,
      borrower: requiredText(borrower),
      amount: data.amount,
      rate,
    });
    return { id, reference: ref, interest_rate: rate };
  });
}

async function lock(tx: Tx, id: number): Promise<Loan> {
  const loan = isId(id) ? await tx.get(byId(refs.loans, id)) : null;
  if (!loan) throw HttpError.notFound("That loan does not exist.");
  return loan;
}

/** The form saves part by part as the admin fills it in. */
export async function saveLoanKyc(id: number, input: Readonly<Record<string, unknown>>, actorId: number) {
  const changes = readKyc(input);
  await transaction(async (tx) => {
    const loan = await lock(tx, id);
    if (Object.keys(changes).length === 0 && loan.kyc) return;
    tx.update(byId(refs.loans, id), { kyc: { ...blankKyc(id), ...loan.kyc, ...changes } });
    tx.audit(actorId, "loan.kyc", `loan:${id}`, Object.keys(changes));
  });
}

/** There is no rate to set here — it was fixed when the loan was raised. */
export async function approveLoan(id: number, actorId: number) {
  await transaction(async (tx) => {
    const loan = await lock(tx, id);
    if (loan.status !== "pending") throw HttpError.conflict("Only a pending application can be approved.");
    if (!loan.kyc?.consent_given) throw HttpError.badRequest("The saver's consent is not recorded yet.");
    tx.update(byId(refs.loans, id), { status: "approved", decidedBy: actorId, decidedAt: now() });
    tx.audit(actorId, "loan.approve", `loan:${id}`, { reference: loan.reference });
  });
}

export async function declineLoan(id: number, actorId: number, reason: string | null) {
  await transaction(async (tx) => {
    const loan = await lock(tx, id);
    if (loan.status !== "pending" && loan.status !== "draft") {
      throw HttpError.conflict("That application has already been decided.");
    }
    tx.update(byId(refs.loans, id), { status: "declined", decidedBy: actorId, decidedAt: now() });
    tx.audit(actorId, "loan.decline", `loan:${id}`, { reference: loan.reference, reason: text(reason) });
  });
}

/** The money has gone out: the loan becomes active and carries principal plus interest. */
export async function disburse(id: number, actorId: number) {
  await transaction(async (tx) => {
    const loan = await lock(tx, id);
    if (loan.status !== "approved") throw HttpError.conflict("Approve the loan before paying it out.");
    const balance = loan.amount + flat(loan.amount, loan.interestRate);
    tx.update(byId(refs.loans, id), { status: "active", balance, disbursedAt: now() });
    tx.audit(actorId, "loan.disburse", `loan:${id}`, { reference: loan.reference, balance });
  });
}

export async function recordRepayment(id: number, amount: number, actorId: number, collectorId: number | null) {
  return transaction(async (tx) => {
    const loan = await lock(tx, id);
    if (loan.status !== "active") throw HttpError.conflict("That loan is not running.");
    if (amount > loan.balance) throw HttpError.badRequest("That is more than the loan still owes.");
    if (collectorId !== null) await mustExist(tx, byId(refs.staff, collectorId));

    const balance = loan.balance - amount;
    const repayment = { id: await tx.next("loan_repayments"), amount, collectorId, paidAt: now() };
    tx.update(byId(refs.loans, id), {
      balance,
      status: balance === 0 ? "repaid" : "active",
      repayments: [...loan.repayments, repayment],
    });
    tx.audit(actorId, "loan.repayment", `loan:${id}`, { amount, balance });
    return { balance, repaid: balance === 0 };
  });
}
