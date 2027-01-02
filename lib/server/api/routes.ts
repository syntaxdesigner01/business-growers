import "server-only";
import type { NextRequest } from "next/server";
import { can } from "../auth/permissions";
import { ROLES, type Actor, type Role } from "../auth/types";
import { allSettings, permissionMatrix, STATES } from "../config";
import * as refs from "../data/refs";
import { Store } from "../data/store";
import * as finance from "../repositories/finance";
import * as expenseReads from "../repositories/expenses";
import * as payrollReads from "../repositories/payroll";
import * as expenses from "../services/expenses";
import * as salaries from "../services/salaries";
import { MAX_RANGE_DAYS, presets, readRange } from "../finance/range";
import { csvFilename, entriesCsv } from "../finance/csv";
import * as cardReads from "../repositories/cards";
import { activeDays } from "../repositories/days";
import * as customerReads from "../repositories/customers";
import * as dashboard from "../repositories/dashboard";
import * as money from "../repositories/money";
import * as postingReads from "../repositories/postings";
import * as staffReads from "../repositories/staff";
import { historyPeople, listHistory } from "../repositories/history";
import { HISTORY_KINDS, readCursor } from "../history";
import * as cards from "../services/cards";
import * as customers from "../services/customers";
import * as loans from "../services/loans";
import * as messages from "../services/messages";
import * as remittances from "../services/remittances";
import * as savings from "../services/savings";
import * as settings from "../services/settings";
import * as staff from "../services/staff";
import { snapshot, syncPostings, syncSavers, takenAt } from "../services/sync";
import * as withdrawals from "../services/withdrawals";
import { findStaff, publicStaff } from "../staff/staff";
import { requiredName } from "../person-name";
import { isDate, parseWhen, today } from "../time";
import { HttpError } from "./errors";
import type { Input } from "./input";
import { ok } from "./response";
import { staffRoute } from "./route";
import { photoFrom, readPhoto, removePhoto, type PhotoKind } from "../photos/photos";

// Every endpoint of app/api.php that has no route file of its own, in the same order.
// These handlers stay thin: check the role, read the request, call a service or repository.

const ADMIN: readonly Role[] = ["admin", "super_admin"];
const SUPER: readonly Role[] = ["super_admin"];
const COLLECTOR: readonly Role[] = ["collector"];
// The books are the owner's. Scaffolded provisionally (docs/concerns.md): the call that asked
// for new roles described the accountant as having the same read/record access to Finance an
// admin already has, so they join super_admin here rather than a brand-new permission key.
const FINANCE: readonly Role[] = ["super_admin", "accountant"];

type Handler = ReturnType<typeof staffRoute>;

const signedIn = staffRoute.bind(null, {});
const admin = staffRoute.bind(null, { roles: ADMIN });
const superAdmin = staffRoute.bind(null, { roles: SUPER });
const collector = staffRoute.bind(null, { roles: COLLECTOR });
const finance_ = staffRoute.bind(null, { roles: FINANCE });

const created = (data: unknown) => ok(data, 201);
const flag = (value: unknown) => value === true || value === 1 || value === "1" || value === "true";
const object = (value: unknown) =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;

/** A collector only ever sees their own round. */
const ownRound = (actor: Actor, requested: number | null) => (actor.role === "collector" ? actor.id : requested);

const notYours = () => HttpError.forbidden("That is not on your round.");

/** What the browser is given for a stored photo: a link to our own gate, never to Cloudinary. */
const photoLink = (kind: PhotoKind, id: number) => `/api/photos/${kind}/${id}`;

/** A KYC record with its stored photo id swapped for a link to the gate. */
function shapeKyc(kind: PhotoKind, id: number, record: Record<string, unknown> | undefined) {
  if (!record) return null;
  return { ...record, photo_path: record.photo_path ? photoLink(kind, id) : null };
}

/** One day of rounds: who collected what, what they handed in, and the payments behind it. */
async function remittanceDay(store: Store, date: string) {
  return {
    date,
    collectors: await staffReads.collectorPerformance(store, date),
    submissions: await money.submissionsOn(store, date),
    remittances: await money.listRemittances(store, null, null, date),
    // What the day's total is actually made of, so a figure that looks wrong can be opened
    // rather than chased on another screen. Declined and reversed come too: the office needs
    // to see them even though they do not count.
    postings: await postingReads.listPostings(store, { date, limit: 500 }),
  };
}

/** The optional first card on the add-saver form, sent nested or flat. */
function openingCard(input: Input): { dailyAmount: number } | null {
  const nested = object(input.value("card"));
  const source: Record<string, unknown> = nested?.daily_amount ? nested : input.all();
  const amount = Math.trunc(Number(source.daily_amount || NaN));
  return Number.isFinite(amount) && amount > 0 ? { dailyAmount: amount } : null;
}

const get = (path: string, handler: Handler) => ["GET", path, handler] as const;
const post = (path: string, handler: Handler) => ["POST", path, handler] as const;
const patch = (path: string, handler: Handler) => ["PATCH", path, handler] as const;
const del = (path: string, handler: Handler) => ["DELETE", path, handler] as const;

const routes = [
  // ---------- what every screen loads first ----------
  get("/bootstrap", signedIn(async ({ actor }) => {
    const store = new Store();
    const isAdmin = ADMIN.includes(actor.role);
    return {
      staff: await publicStaff((await findStaff(actor.id))!),
      markets: await staffReads.listMarkets(store),
      settings: await allSettings(),
      states: STATES,
      badges: isAdmin ? await dashboard.badges(store) : [],
      permissions: await permissionMatrix(),
      collectors: isAdmin
        ? (await staffReads.listStaff(store, "collector")).map(({ id, name, market }) => ({ id, name, market }))
        : [],
    };
  })),

  // ---------- dashboard ----------
  get("/dashboard", admin(({ input }) => {
    const range = input.query("range");
    return dashboard.summary(new Store(), range === "days" || range === "year" ? range : "month");
  })),
  // "Has anything moved?" — what the console's own one-minute refresh asks, so a full reload
  // only happens when the answer changes. Aggregates only; see dashboard.pulse().
  get("/pulse", admin(() => dashboard.pulse())),
  get("/badges", admin(() => dashboard.badges(new Store()))),
  // What everyone did, in plain words. Super admin only, and so is the raw log under it: a
  // section hidden from an admin must not be readable by asking for it directly.
  get("/history", superAdmin(async ({ input }) => {
    const store = new Store();
    const day = input.query("day");
    const kind = HISTORY_KINDS.find((name) => name === input.query("kind")) ?? null;
    return {
      ...(await listHistory(store, {
        after: readCursor(input.query("after")),
        day: day && isDate(day) ? day : null,
        kind,
        staffId: input.queryInt("staff"),
        search: input.query("q"),
      })),
      people: await historyPeople(store),
      kinds: HISTORY_KINDS,
    };
  })),
  get("/audit", superAdmin(({ input }) => dashboard.listAudit(new Store(), input.queryInt("limit") ?? 100))),

  // ---------- savers ----------
  get("/customers", signedIn(async ({ input, actor }) => {
    const store = new Store();
    return {
      customers: await customerReads.listCustomers(store, {
        status: input.query("status"),
        collectorId: ownRound(actor, input.queryInt("collector_id")),
        marketId: input.queryInt("market_id"),
        search: input.query("q"),
      }),
      counts: await customerReads.customerCounts(store),
    };
  })),
  get("/customers/picker", signedIn(({ input, actor }) =>
    customerReads.pickList(new Store(), ownRound(actor, input.queryInt("collector_id"))))),
  get("/customers/:id", signedIn(async ({ params, actor }) => {
    const store = new Store();
    const id = Number(params.id);
    const customer = await customerReads.findCustomer(store, id);
    if (!customer) throw HttpError.notFound("That saver does not exist.");
    const own = actor.role === "collector";
    if (own && customer.collector_id !== actor.id) throw notYours();
    return {
      ...customer,
      postings: await postingReads.listPostings(store, { customerId: id, limit: 20 }),
      // Identity documents are for the office only — including from the collector who took
      // them down. Deliberate, and checked: the LIST endpoint scopes collectors to their own
      // round, and this one applies the same scope rather than treating the id as permission
      // in itself. Whenever a list is scoped, check the detail endpoint beside it.
      kyc: own ? null : shapeKyc("customer", id, (await refs.byId(refs.customerKyc, id).get()).data()),
    };
  })),
  post("/customers", staffRoute({ roles: ["admin", "super_admin", "collector"] }, async (context) => {
    const { input, actor } = context;
    if (actor.role === "collector") await requirePermission(actor, "request_new_saver", "Your role cannot add savers.");
    const kyc = object(input.value("kyc"));
    return created(await customers.createCustomer({
      name: requiredName(input.all()),
      nickname: input.string("nickname"),
      phone: input.required("phone"),
      email: input.string("email"),
      marketId: input.optionalInt("market_id"),
      stall: input.string("stall"),
      trade: input.string("trade"),
      collectorId: input.optionalInt("collector_id"),
      card: openingCard(input),
      // Made on the device before sending, so a re-send is safe.
      requestRef: input.string("request_ref"),
      kyc: kyc as Parameters<typeof customers.createCustomer>[0]["kyc"],
    }, actor));
  })),
  patch("/customers/:id", admin(async ({ params, input, actor }) => {
    await customers.updateCustomer(Number(params.id), input.all(), actor.id);
    return customerReads.findCustomer(new Store(), Number(params.id));
  })),
  // Verifying may carry the details the office filled in while looking at the request, and the
  // first card's daily amount, so the record and its first product open together.
  post("/customers/:id/verify", admin(async ({ params, input, actor }) => {
    await customers.verifyCustomer(Number(params.id), actor.id, input.all(), input.optionalInt("daily_amount"));
    return customerReads.findCustomer(new Store(), Number(params.id));
  })),
  post("/customers/:id/decline", admin(async ({ params, actor }) => {
    await customers.declineCustomer(Number(params.id), actor.id);
    return customerReads.findCustomer(new Store(), Number(params.id));
  })),
  post("/customers/:id/status", admin(async ({ params, input, actor }) => {
    await customers.setCustomerStatus(Number(params.id), input.oneOf("status", ["active", "paused", "closed"]), actor.id);
    return customerReads.findCustomer(new Store(), Number(params.id));
  })),
  post("/customers/:id/kyc", admin(async ({ params, input, actor }) => {
    const id = Number(params.id);
    const previous = String((await refs.byId(refs.customerKyc, id).get()).data()?.photo_path ?? "") || null;
    const photo = await photoFrom(input, "customer");
    try {
      await customers.saveCustomerKyc(id, {
        bvn: input.string("bvn"),
        nin: input.string("nin"),
        state_of_origin: input.string("state_of_origin"),
        lga_of_origin: input.string("lga_of_origin"),
        state_of_residence: input.string("state_of_residence"),
        home_address: input.string("home_address"),
        photo_path: photo,
      }, actor.id);
    } catch (error) {
      await removePhoto(photo);
      throw error;
    }
    if (photo) await removePhoto(previous);
    return { saved: true };
  })),
  // The only way to see an identity photo: signed in as the office, through our own server.
  get("/photos/:kind/:id", admin(async ({ params, actor }) => {
    const kind = params.kind;
    if (kind !== "customer" && kind !== "staff") throw HttpError.notFound("There is no photo on file.");
    if (kind === "staff" && actor.role !== "super_admin") throw HttpError.forbidden();
    const id = Number(params.id);
    const stored = (await refs.byId(kind === "customer" ? refs.customerKyc : refs.staffKyc, id).get()).data();
    if (!stored?.photo_path) throw HttpError.notFound("There is no photo on file.");
    const { bytes, type } = await readPhoto(String(stored.photo_path));
    return new Response(Buffer.from(bytes), {
      headers: { "content-type": type, "cache-control": "private, max-age=300", "x-content-type-options": "nosniff" },
    });
  })),

  // ---------- cards ----------
  get("/cards", signedIn(async ({ input, actor }) => {
    const store = new Store();
    return {
      cards: await cardReads.listCards(store, {
        status: input.query("status"),
        customerId: input.queryInt("customer_id"),
        completingIn: input.queryInt("completing_in"),
        search: input.query("search"),
        collectorId: ownRound(actor, null),
      }),
      counts: await cardReads.cardCounts(store),
      held: await cardReads.heldTotal(store),
      commission: await cardReads.commissionTotal(store),
      completing: await cardReads.listCards(store, {
        status: "active",
        completingIn: 3,
        collectorId: ownRound(actor, null),
      }),
    };
  })),
  get("/cards/:id", signedIn(async ({ params, actor }) => {
    const store = new Store();
    const card = await cardReads.findCard(store, Number(params.id));
    if (!card) throw HttpError.notFound("That card does not exist.");
    if (actor.role === "collector") {
      const holder = (await store.customersById()).get(card.customer_id);
      if (card.collector_id !== actor.id && holder?.collectorId !== actor.id) throw notYours();
    }
    return card;
  })),
  /** The card as the saver's paper card looks: one entry per box. */
  get("/cards/:id/boxes", signedIn(async ({ params, actor }) => {
    const store = new Store();
    const card = await cardReads.boxesOf(store, Number(params.id));
    if (!card) throw HttpError.notFound("That card does not exist.");
    if (actor.role === "collector") {
      const holder = (await store.customersById()).get(card.customer_id);
      if (card.collector_id !== actor.id && holder?.collectorId !== actor.id) throw notYours();
    }
    return card;
  })),
  post("/cards", admin(async ({ input, actor }) => {
    const result = await cards.openCard({
      customerId: input.requiredInt("customer_id", 1),
      dailyAmount: input.requiredInt("daily_amount", 1),
      collectorId: input.optionalInt("collector_id"),
      openedOn: input.string("opened_on"),
      note: input.string("note"),
    }, actor.id);
    return created({ ...result, card: await cardReads.findCard(new Store(), result.id) });
  })),
  patch("/cards/:id", admin(async ({ params, input, actor }) => {
    const id = Number(params.id);
    const sent = (key: string) => input.value(key) !== undefined && input.value(key) !== null;
    await cards.updateCard(id, {
      ...(sent("collector_id") ? { collectorId: input.optionalInt("collector_id") } : {}),
      ...(sent("note") ? { note: input.string("note") } : {}),
    }, actor.id);
    return cardReads.findCard(new Store(), id);
  })),
  post("/cards/:id/cancel", admin(async ({ params, actor }) => {
    await cards.cancelCard(Number(params.id), actor.id);
    return { removed: true };
  })),
  /** What the co-op has earned, for the office's own report. */
  get("/commissions", admin(async ({ input }) => {
    const store = new Store();
    const month = input.query("month");
    return {
      total: await cardReads.commissionTotal(store),
      month: await cardReads.commissionTotal(store, month ?? today().slice(0, 7)),
    };
  })),

  // ---------- staff ----------
  get("/staff", admin(async ({ input }) => {
    const store = new Store();
    const date = input.query("date");
    return {
      staff: await staffReads.listStaff(store, input.query("role")),
      performance: await staffReads.collectorPerformance(store, date && isDate(date) ? date : today()),
      markets: await staffReads.listMarkets(store),
    };
  })),
  get("/staff/:id", admin(async ({ params, actor }) => {
    const store = new Store();
    const id = Number(params.id);
    const member = await staffReads.findStaffRow(store, id);
    if (!member) throw HttpError.notFound("That staff member does not exist.");
    return {
      ...member,
      postings: await postingReads.listPostings(store, { collectorId: id, limit: 10 }),
      // Staff identity documents are the super admin's to see, matching /photos/staff/:id —
      // and loaded here rather than on the bulk list, which has no business carrying a NIN.
      kyc: actor.role === "super_admin"
        ? shapeKyc("staff", id, (await refs.byId(refs.staffKyc, id).get()).data())
        : null,
    };
  })),
  post("/staff", superAdmin(async ({ input, actor }) => {
    const photo = await photoFrom(input, "staff");
    try {
      return created(await staff.createStaff({
        name: requiredName(input.all()),
        phone: input.required("phone"),
        role: input.oneOf("role", ROLES),
        email: input.required("email"),
        marketId: input.optionalInt("market_id"),
        dailyTarget: input.optionalInt("daily_target") ?? 0,
        monthlySalary: input.optionalInt("monthly_salary"),
        password: input.string("password"),
        kyc: {
          nin: input.string("nin"),
          state_of_origin: input.string("state_of_origin"),
          lga_of_origin: input.string("lga_of_origin"),
          state_of_residence: input.string("state_of_residence"),
          home_address: input.string("home_address"),
          photo_path: photo,
        },
      }, actor.id));
    } catch (error) {
      await removePhoto(photo);
      throw error;
    }
  })),
  post("/staff/:id/activate", superAdmin(async ({ params, actor }) => {
    await staff.activateStaff(Number(params.id), actor.id);
    return staffReads.findStaffRow(new Store(), Number(params.id));
  })),
  patch("/staff/:id", superAdmin(async ({ params, input, actor }) => {
    await staff.updateStaff(Number(params.id), input.all(), actor.id);
    return staffReads.findStaffRow(new Store(), Number(params.id));
  })),
  post("/staff/:id/status", superAdmin(async ({ params, input, actor }) => {
    await staff.setStaffStatus(Number(params.id), input.oneOf("status", ["active", "on_leave", "suspended"]), actor.id);
    return staffReads.findStaffRow(new Store(), Number(params.id));
  })),
  post("/staff/:id/credential", superAdmin(async ({ params, input, actor }) => {
    await staff.resetCredential(Number(params.id), input.string("secret"), actor.id);
    return { reset: true };
  })),
  // Someone has left: the account goes, the history stays. `to` says who takes their savers,
  // or null to release the round and decide later — either answer completes the removal.
  post("/staff/:id/offboard", superAdmin(async ({ params, input, actor }) => {
    const moved = await staff.offboard(Number(params.id), input.optionalInt("to"), actor.id);
    return { removed: true, ...moved };
  })),
  // Moving a round on its own, for someone who has merely changed market.
  post("/staff/:id/reassign", superAdmin(async ({ params, input, actor }) =>
    staff.reassignRound(Number(params.id), input.optionalInt("to"), actor.id))),
  del("/staff/:id", superAdmin(async ({ params, actor }) => {
    await staff.deleteStaff(Number(params.id), actor.id);
    return { deleted: true };
  })),

  // ---------- markets ----------
  post("/markets", superAdmin(async ({ input, actor }) => created(await staff.createMarket({
    name: input.required("name"),
    lga: input.required("lga"),
    state: input.required("state"),
  }, actor.id)))),
  del("/markets/:id", superAdmin(async ({ params, actor }) => {
    await staff.deleteMarket(Number(params.id), actor.id);
    return { deleted: true };
  })),

  // ---------- posting ledger ----------
  get("/postings", signedIn(async ({ input, actor }) => ({
    postings: await postingReads.listPostings(new Store(), {
      status: input.query("status"),
      collectorId: ownRound(actor, input.queryInt("collector")),
      customerId: input.queryInt("customer"),
      cardId: input.queryInt("card"),
      date: input.query("date"),
      from: input.query("from"),
      to: input.query("to"),
      limit: input.queryInt("limit"),
    }),
    pending: await postingReads.pendingCount(),
  }))),
  post("/postings", staffRoute({ roles: ["admin", "super_admin", "collector"] }, async ({ input, actor }) => {
    const byCollector = actor.role === "collector";
    if (byCollector) await requirePermission(actor, "post_collections", "Your role cannot post collections.");
    const sentTime = input.string("posted_at");
    if (sentTime !== null && parseWhen(sentTime) === null) throw HttpError.badRequest("That date is not valid.");
    return created(await savings.post({
      cardId: input.requiredInt("card_id", 1),
      collectorId: byCollector ? actor.id : (input.optionalInt("collector_id") ?? actor.id),
      days: input.requiredInt("days", 1),
      method: input.oneOf("method", ["cash", "transfer"]) ?? "cash",
      channel: input.oneOf("channel", ["collector", "office", "transfer"]) ?? (byCollector ? "collector" : "office"),
      // A collector's device may run ahead; the office may date an entry as it needs.
      postedAt: byCollector || sentTime === null ? takenAt(sentTime) : parseWhen(sentTime)!,
      note: input.string("note"),
      reference: input.string("reference"),
    }, actor.id));
  })),
  // `days` corrects what the collector marked; the amount follows from the card's daily amount.
  // Only reachable while no money has moved — an approved posting has to be reversed first.
  post("/postings/:id/approve", admin(async ({ params, input, actor }) => {
    await savings.approve(Number(params.id), actor.id, input.optionalInt("days"), input.string("note"));
    return postingReads.findPosting(new Store(), Number(params.id));
  })),
  // Its own verb, not an approval: this puts back money that was deliberately taken off a card.
  post("/postings/:id/restore", admin(async ({ params, input, actor }) => {
    await savings.restore(Number(params.id), actor.id, input.string("note"));
    return postingReads.findPosting(new Store(), Number(params.id));
  })),
  post("/postings/:id/decline", admin(async ({ params, input, actor }) => {
    await savings.decline(Number(params.id), actor.id, input.string("note"));
    return postingReads.findPosting(new Store(), Number(params.id));
  })),
  post("/postings/:id/reverse", admin(async ({ params, input, actor }) => {
    await savings.reverse(Number(params.id), actor.id, input.string("note"));
    return postingReads.findPosting(new Store(), Number(params.id));
  })),
  // A flag is a note for a second look, not a verdict — it never touches status, so it carries
  // no role restriction beyond "an admin can see this posting at all".
  post("/postings/:id/flag", admin(async ({ params, input, actor }) => {
    await savings.flag(Number(params.id), input.required("note"), actor.id);
    return postingReads.findPosting(new Store(), Number(params.id));
  })),

  // ---------- money out ----------
  get("/withdrawals", admin(async ({ input }) => {
    const store = new Store();
    return {
      withdrawals: await money.listWithdrawals(store, input.query("status")),
      counts: await money.withdrawalCounts(store),
      waiting_on_notice: await money.waitingOnNotice(store),
      owed_to_savers: await money.owedToSavers(store),
    };
  })),
  // The office raises a request, and so may a collector for a saver on their own round — the
  // saver asks at the stall. Either way it only ever lands as pending: the office approves and pays.
  post("/withdrawals", staffRoute({ roles: [...ADMIN, "collector"] }, async ({ input, actor }) => {
    if (actor.role === "collector") {
      await requirePermission(actor, "request_withdrawals", "Your role cannot request withdrawals.");
    }
    return created(await withdrawals.requestWithdrawal({
      cardId: input.requiredInt("card_id", 1),
      amount: input.requiredInt("amount", 1),
      method: input.oneOf("method", ["cash", "transfer"]) ?? "cash",
      bankName: input.string("bank_name"),
      bankAccountNo: input.string("account_no"),
    }, actor.id, actor.role === "collector" ? actor.id : undefined));
  })),
  ...(["approve", "decline", "pay", "reopen"] as const).map((action) =>
    // Deciding a payout is gated by the roles matrix, not just by being an admin.
    post(`/withdrawals/:id/${action}`, staffRoute({ roles: ADMIN, permission: "approve_withdrawals" },
      async ({ params, input, actor }) => {
        const id = Number(params.id);
        // Only a super admin may pay before the notice is up.
        const waive = flag(input.value("waive_notice")) && actor.role === "super_admin";
        if (action === "approve") await withdrawals.decide(id, "approved", actor.id, waive);
        else if (action === "decline") await withdrawals.decide(id, "declined", actor.id);
        else if (action === "pay") await withdrawals.pay(id, actor.id);
        else await withdrawals.reopen(id, actor.id);
        return money.findWithdrawal(new Store(), id);
      }))),

  // ---------- remittance ----------
  // One day, read server-side. Registered before anything that could swallow `day` as an :id.
  // The date comes off the QUERY STRING: on a GET there is no body to read it from, and a
  // silently defaulted date makes every day look identical.
  get("/remittances/day", admin(async ({ input }) => {
    const asked = input.query("date");
    const date = asked && isDate(asked) ? asked : today();
    return remittanceDay(new Store(), date);
  })),
  // The days before one, newest first, in the same shape as the day itself. Without this the
  // page held a single day, so yesterday's rounds looked wiped every midnight.
  get("/remittances/history", admin(async ({ input }) => {
    const asked = input.query("before");
    const before = asked && isDate(asked) ? asked : today();
    const count = Math.max(1, Math.min(input.queryInt("days") ?? 7, 31));
    const store = new Store();
    const rounds = (await store.remittances()).map((r) => r.roundDate);
    const { days, more } = await activeDays(before, count, rounds, postingReads.postingDayBefore);
    const shaped = await Promise.all(days.map((date) => remittanceDay(store, date)));
    return {
      before,
      more,
      // Only who was on the day. Today lists everyone, to show who is still out; an old day
      // padded with people who did nothing is only harder to read.
      days: shaped.map((day) => {
        const on = new Set([...day.postings.map((p) => p.collector_id), ...day.remittances.map((r) => r.collector_id)]);
        return { ...day, collectors: day.collectors.filter((c) => on.has(c.id)) };
      }),
    };
  })),
  get("/remittances", signedIn(async ({ input, actor }) => {
    const store = new Store();
    return {
      remittances: await money.listRemittances(store, input.query("status"), ownRound(actor, input.queryInt("collector"))),
      pending: await money.pendingRemittances(store),
    };
  })),
  post("/remittances", collector(async ({ input, actor }) => created(await remittances.handIn(
    actor.id,
    input.requiredInt("handed_in"),
    input.oneOf("method", ["cash", "transfer"]) ?? "cash",
    input.string("round_date"),
    input.string("note"),
  )))),
  // Counting the cash and approving the round are the same act, and the verdict is passed in:
  // a count short of what was expected is a number, not a decision.
  post("/remittances/:id/count", staffRoute({ roles: ADMIN, permission: "confirm_remittance" },
    async ({ params, input, actor }) => {
      const id = Number(params.id);
      await remittances.count(
        id,
        // Deliberately no floor here. requiredInt's own refusal reads "`counted` must be at
        // least 0", which is true and is not written for the person reading it; the service
        // says "A count cannot be negative."
        input.requiredInt("counted", Number.MIN_SAFE_INTEGER),
        input.oneOf("status", ["approved", "disputed"]) ?? "approved",
        actor.id,
        input.string("note"),
        // Re-opening a round the office already approved is a super admin's call.
        actor.role === "super_admin",
      );
      return money.findRemittance(new Store(), (r) => r.id === id);
    })),
  // Giving up on money the co-op is owed. Graver than approving a round, so a super admin only.
  post("/remittances/:id/write-off", superAdmin(async ({ params, input, actor }) => {
    const id = Number(params.id);
    await remittances.writeOff(id, actor.id, input.string("note"));
    return money.findRemittance(new Store(), (r) => r.id === id);
  })),
  post("/remittances/:id/payback", staffRoute({ roles: ADMIN, permission: "confirm_remittance" },
    async ({ params, input, actor }) => {
      const id = Number(params.id);
      await remittances.recordPayback(
        id,
        input.requiredInt("amount", 1),
        input.oneOf("method", ["cash", "transfer"]) ?? "cash",
        input.string("paid_on"),
        input.string("note"),
        actor.id,
      );
      return money.findRemittance(new Store(), (r) => r.id === id);
    })),

  // ---------- loans ----------
  get("/loans", admin(async ({ input }) => {
    const store = new Store();
    const counts = await money.loanCounts(store);
    return {
      loans: await money.listLoans(store, input.query("status")),
      counts: Object.keys(counts).length ? counts : [],
      outstanding: await money.loansOutstanding(store),
      states: STATES,
    };
  })),
  get("/loans/:id", admin(async ({ params }) => {
    const loan = await money.findLoan(new Store(), Number(params.id));
    if (!loan) throw HttpError.notFound("That loan does not exist.");
    return { ...loan, progress: money.kycProgress(loan.kyc) };
  })),
  post("/loans", admin(async ({ input, actor }) => created(await loans.createLoan({
    // The rate comes from settings by repayment frequency, so any interest_rate sent is ignored.
    kind: input.string("kind") ?? "micro_credit",
    repaymentFrequency: input.string("repayment_frequency") ?? "monthly",
    customerId: input.requiredInt("customer_id", 1),
    amount: input.requiredInt("amount", 1),
    termMonths: input.requiredInt("term_months", 1),
    purpose: input.string("purpose"),
    itemDescription: input.string("item_description"),
    itemCost: input.optionalInt("item_cost"),
    status: input.oneOf("status", ["draft", "pending"]) ?? "pending",
    kyc: object(input.value("kyc")) ?? {},
  }, actor.id)))),
  patch("/loans/:id/kyc", admin(async ({ params, input, actor }) => {
    const id = Number(params.id);
    await loans.saveLoanKyc(id, input.all(), actor.id);
    const loan = (await money.findLoan(new Store(), id))!;
    return { kyc: loan.kyc, progress: money.kycProgress(loan.kyc) };
  })),
  ...(["approve", "decline", "disburse"] as const).map((action) =>
    post(`/loans/:id/${action}`, staffRoute({ roles: ADMIN, permission: "approve_loans" },
      async ({ params, input, actor }) => {
        const id = Number(params.id);
        if (action === "approve") await loans.approveLoan(id, actor.id);
        else if (action === "decline") await loans.declineLoan(id, actor.id, input.string("reason"));
        else await loans.disburse(id, actor.id);
        return money.findLoan(new Store(), id);
      }))),
  post("/loans/:id/repayment", staffRoute({ roles: ["admin", "super_admin", "collector"] }, ({ params, input, actor }) =>
    loans.recordRepayment(
      Number(params.id),
      input.requiredInt("amount", 1),
      actor.id,
      actor.role === "collector" ? actor.id : input.optionalInt("collector_id"),
    ))),

  // ---------- the books ----------
  // Every one of these is super_admin or accountant: the books are the owner's, and an admin
  // who can run the day-to-day work still has no reason to see all-time earnings or export the
  // ledger. The accountant role is provisional — see the FINANCE role list above.
  get("/finance/books", finance_(async ({ input }) =>
    finance.books(new Store(), readRange(input)))),
  get("/finance/stream", finance_(async ({ input }) =>
    finance.stream(new Store(), readRange(input), input.queryInt("page") ?? 1, input.queryInt("per_page") ?? 100))),
  get("/finance/cash-book", finance_(async ({ input }) =>
    finance.cashBook(new Store(), readRange(input)))),
  get("/finance/reconciliation", finance_(async ({ input }) => ({
    range: readRange(input),
    rounds: await finance.reconciliation(new Store(), readRange(input)),
  }))),
  get("/finance/periods", finance_(() => ({ presets: presets(), max_days: MAX_RANGE_DAYS }))),

  /**
   * The period as a file. Returns a Response rather than JSON, the way /photos/:kind/:id does.
   * A plain link carries the session cookie and a GET needs no CSRF token, so the browser can
   * download it without the client having to assemble a blob.
   */
  get("/finance/export", finance_(async ({ input }) => {
    const store = new Store();
    const range = readRange(input);
    const rows = await finance.entriesFor(store, range);
    const body = entriesCsv(rows, await finance.officeCash(store));
    return new Response(body, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="${csvFilename(range.from, range.to)}"`,
        "cache-control": "no-store",
      },
    });
  })),

  get("/finance/expenses", finance_(async ({ input }) => {
    const store = new Store();
    const range = readRange(input);
    return { range, expenses: await expenseReads.listExpenses(store, range, input.query("category")) };
  })),
  post("/finance/expenses", finance_(async ({ input, actor }) => created(await expenses.recordExpense({
    category: input.string("category"),
    amount: input.requiredInt("amount", 1),
    spentAt: input.string("spent_at"),
    method: input.oneOf("method", ["cash", "transfer"]) ?? "cash",
    payee: input.string("payee"),
    note: input.string("note"),
    marketId: input.optionalInt("market_id"),
    staffId: input.optionalInt("staff_id"),
  }, actor.id)))),
  post("/finance/expenses/:id/void", finance_(async ({ params, input, actor }) => {
    await expenses.voidExpense(Number(params.id), actor.id, input.string("reason"));
    return { voided: true };
  })),

  // Who is paid what, and who has been paid this month. Pay-with-override is deliberately a
  // single staff member at a time; paying several at once never takes a figure other than the
  // one already on each record, which is why there is no "amount" on the all-at-once route.
  get("/finance/payroll", finance_(async ({ input }) => {
    const month = input.query("month") ?? today().slice(0, 7);
    return payrollReads.payrollFor(new Store(), month);
  })),
  post("/finance/payroll/:id/pay", finance_(async ({ params, input, actor }) => {
    const month = input.string("month") ?? today().slice(0, 7);
    return created(await salaries.paySalary(
      Number(params.id), month, input.optionalInt("amount"), input.string("note"), actor.id,
    ));
  })),
  post("/finance/payroll/pay-all", finance_(async ({ input, actor }) => {
    const month = input.string("month") ?? today().slice(0, 7);
    return created(await salaries.payAllDue(month, actor.id));
  })),

  // ---------- communication ----------
  get("/messages", admin(async ({ input }) => ({
    messages: await dashboard.listMessages(new Store(), input.query("channel"), input.queryInt("limit") ?? 100),
    stats: await dashboard.messageStats(),
  }))),
  post("/messages", admin(async ({ input, actor }) => created(await messages.queueMessage(
    input.oneOf("channel", ["sms", "whatsapp", "in_app"]) ?? "sms",
    input.required("audience"),
    input.required("body"),
    actor.id,
  )))),
  post("/messages/audience", admin(async ({ input }) => ({
    recipients: await messages.audienceSize(input.required("audience")),
  }))),

  // ---------- settings ----------
  get("/settings", admin(async () => ({ settings: await allSettings(), permissions: await permissionMatrix() }))),
  patch("/settings", superAdmin(async ({ input, actor }) => {
    await settings.updateSettings(input.value("settings"), actor.id);
    return allSettings();
  })),
  patch("/permissions", superAdmin(async ({ input, actor }) => {
    await settings.updatePermissions(input.value("permissions"), actor.id);
    return permissionMatrix();
  })),

  // ---------- collector app ----------
  get("/collector/today", collector(async ({ input, actor }) => {
    const store = new Store();
    const asked = input.query("date");
    const date = asked && isDate(asked) ? asked : today();
    return {
      ...(await snapshot(store, actor.id, date)),
      remittance: await money.findRemittance(store, (r) => r.collectorId === actor.id && r.roundDate === date),
      postings: await postingReads.listPostings(store, { collectorId: actor.id, date, limit: 100 }),
      // Savers sent in that the office has not verified yet.
      pending: await customerReads.listCustomers(store, { status: "pending", collectorId: actor.id }),
    };
  })),
  get("/collector/history", collector(async ({ actor }) => {
    const store = new Store();
    return {
      postings: await postingReads.listPostings(store, { collectorId: actor.id, limit: 100 }),
      remittances: await money.listRemittances(store, null, actor.id),
    };
  })),
  get("/collector/payouts", collector(async ({ actor }) => {
    const store = new Store();
    const savers = await store.customersById();
    const due = (await money.listWithdrawals(store, "approved")).filter((w) => w.payable_now).reverse();
    return {
      withdrawals: due.flatMap((w) => {
        const saver = savers.get(w.customer_id);
        if (saver?.collectorId !== actor.id) return [];
        // What the saver collects. The co-op's day was taken when they asked.
        return [{ id: w.id, reference: w.reference, customer: saver.fullName, stall: saver.stall, amount: w.amount }];
      }),
    };
  })),
  post("/collector/payouts/:id/deliver", collector(async ({ params, actor }) => {
    const store = new Store();
    const found = (await store.withdrawals()).find((w) => w.id === Number(params.id));
    const saver = found?.customerId ? (await store.customersById()).get(found.customerId) : undefined;
    if (saver?.collectorId !== actor.id) throw HttpError.forbidden("That payout is not for one of your savers.");
    await withdrawals.pay(Number(params.id), actor.id);
    return { delivered: true };
  })),
  post("/sync", collector(async ({ input, actor }) => {
    const queued = input.value("postings") ?? [];
    const queuedSavers = input.value("savers") ?? [];
    if (!Array.isArray(queued)) throw HttpError.badRequest("Send the queued postings as a list.");
    if (!Array.isArray(queuedSavers)) throw HttpError.badRequest("Send the queued savers as a list.");
    if (queued.length > 200) throw HttpError.badRequest("Send at most 200 postings in one batch.");
    if (queuedSavers.length > 200) throw HttpError.badRequest("Send at most 200 savers in one batch.");
    const entries = queued.map(object).filter((entry) => entry !== null);
    const result = await syncPostings(entries, actor.id);
    // Both kinds in one call, answered per kind: accepted / duplicates / failed for each.
    const savers = await syncSavers(queuedSavers.map(object).filter((entry) => entry !== null), actor);
    return { ...result, savers, round: (await snapshot(new Store(), actor.id, today())).round };
  })),
];

async function requirePermission(actor: Actor, permission: string, message: string): Promise<void> {
  if (!(await can(actor, permission))) throw HttpError.forbidden(message);
}

/** Finds the handler for a method and a path under /api, and the values in the path. */
export function match(method: string, segments: string[]): { handler: Handler; params: Record<string, string> } | null {
  for (const [verb, pattern, handler] of routes) {
    if (verb !== method) continue;
    const parts = pattern.slice(1).split("/");
    if (parts.length !== segments.length) continue;
    const params: Record<string, string> = {};
    const fits = parts.every((part, i) => {
      if (!part.startsWith(":")) return part === segments[i];
      params[part.slice(1)] = segments[i];
      return true;
    });
    if (fits) return { handler, params };
  }
  return null;
}

export async function dispatch(request: NextRequest, segments: string[]): Promise<Response | null> {
  const found = match(request.method, segments);
  return found ? found.handler(request, { params: Promise.resolve(found.params) }) : null;
}
