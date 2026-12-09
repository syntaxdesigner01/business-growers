import "server-only";
import type { NextRequest } from "next/server";
import { can } from "../auth/permissions";
import type { Actor, Role } from "../auth/types";
import { allSettings, permissionMatrix, STATES } from "../config";
import * as refs from "../data/refs";
import { Store } from "../data/store";
import * as accountReads from "../repositories/accounts";
import * as catalogue from "../repositories/catalogue";
import * as customerReads from "../repositories/customers";
import * as dashboard from "../repositories/dashboard";
import * as groupReads from "../repositories/groups";
import * as money from "../repositories/money";
import * as postingReads from "../repositories/postings";
import * as staffReads from "../repositories/staff";
import * as accounts from "../services/accounts";
import * as customers from "../services/customers";
import * as groups from "../services/groups";
import * as loans from "../services/loans";
import * as messages from "../services/messages";
import * as packages from "../services/packages";
import * as remittances from "../services/remittances";
import * as savings from "../services/savings";
import * as settings from "../services/settings";
import * as staff from "../services/staff";
import { snapshot, syncPostings, takenAt } from "../services/sync";
import * as withdrawals from "../services/withdrawals";
import { findStaff, publicStaff } from "../staff/staff";
import { isDate, parseWhen, today } from "../time";
import { HttpError } from "./errors";
import type { Input } from "./input";
import { ok } from "./response";
import { publicRoute, staffRoute } from "./route";
import { photoFrom, readPhoto, removePhoto, type PhotoKind } from "../photos/photos";

// Every endpoint of app/api.php that has no route file of its own, in the same order.
// These handlers stay thin: check the role, read the request, call a service or repository.

const ADMIN: readonly Role[] = ["admin", "super_admin"];
const SUPER: readonly Role[] = ["super_admin"];
const COLLECTOR: readonly Role[] = ["collector"];

type Handler = ReturnType<typeof staffRoute>;

const signedIn = staffRoute.bind(null, {});
const admin = staffRoute.bind(null, { roles: ADMIN });
const superAdmin = staffRoute.bind(null, { roles: SUPER });
const collector = staffRoute.bind(null, { roles: COLLECTOR });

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

/** The optional first account on the add-saver form, sent nested or flat. */
function openingAccount(input: Input): accounts.OpenAccount | null {
  const nested = object(input.value("account"));
  const source: Record<string, unknown> = nested?.product ? nested : input.all();
  if (!source.product) return null;
  const int = (key: string) => (Number.isFinite(Number(source[key] || NaN)) ? Math.trunc(Number(source[key])) : null);
  return {
    product: String(source.product),
    termMonths: int("term_months") ?? 0,
    targetAmount: int("target_amount"),
    packageId: int("package_id"),
    principal: int("principal") ?? 0,
  };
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
      packages: await catalogue.listPackages(store),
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
  get("/badges", admin(() => dashboard.badges(new Store()))),
  get("/audit", admin(({ input }) => dashboard.listAudit(new Store(), input.queryInt("limit") ?? 100))),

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
      packages: await catalogue.subscriptions(store, { customerId: id }),
      // Identity documents are for the office only.
      kyc: own ? null : shapeKyc("customer", id, (await refs.byId(refs.customerKyc, id).get()).data()),
    };
  })),
  post("/customers", staffRoute({ roles: ["admin", "super_admin", "collector"] }, async (context) => {
    const { input, actor } = context;
    if (actor.role === "collector") await requirePermission(actor, "request_new_saver", "Your role cannot add savers.");
    return created(await customers.createCustomer({
      fullName: input.required("full_name"),
      phone: input.required("phone"),
      email: input.string("email"),
      marketId: input.optionalInt("market_id"),
      stall: input.string("stall"),
      trade: input.string("trade"),
      collectorId: input.optionalInt("collector_id"),
      account: openingAccount(input),
    }, actor));
  })),
  patch("/customers/:id", admin(async ({ params, input, actor }) => {
    await customers.updateCustomer(Number(params.id), input.all(), actor.id);
    return customerReads.findCustomer(new Store(), Number(params.id));
  })),
  post("/customers/:id/verify", admin(async ({ params, actor }) => {
    await customers.verifyCustomer(Number(params.id), actor.id);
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

  // ---------- the product catalogue ----------
  get("/products", signedIn(async () => ({ products: await catalogue.listProducts(new Store()) }))),
  patch("/products/:id", superAdmin(async ({ params, input, actor }) => {
    await settings.updateProduct(Number(params.id), input.all(), actor.id);
    return catalogue.findProductRow(new Store(), Number(params.id));
  })),
  get("/public/products", publicRoute(async () => ({ products: await catalogue.publicProducts(new Store()) }))),
  get("/quote", publicRoute(async ({ input }) => {
    const code = input.query("product");
    const amount = input.queryInt("amount") ?? 0;
    if (code === null || amount < 1) throw HttpError.badRequest("Choose a product and an amount.");
    const quote = await catalogue.quote(new Store(), code, input.queryInt("term") ?? 0, amount);
    if (!quote) throw HttpError.notFound("That product is not on offer.");
    return quote;
  })),

  // ---------- accounts ----------
  get("/accounts", signedIn(async ({ input, actor }) => {
    const store = new Store();
    return {
      accounts: await accountReads.listAccounts(store, {
        product: input.query("product"),
        status: input.query("status"),
        holder: input.query("holder"),
        customerId: input.queryInt("customer_id"),
        groupId: input.queryInt("group_id"),
        maturingIn: input.queryInt("maturing_in"),
        search: input.query("search"),
        collectorId: ownRound(actor, null),
      }),
      counts: await accountReads.accountCounts(store),
      by_product: await accountReads.countsByProduct(store),
      held: await accountReads.heldTotal(store),
      maturing: await accountReads.listAccounts(store, { maturingIn: 30, collectorId: ownRound(actor, null) }),
    };
  })),
  get("/accounts/:id", signedIn(async ({ params, actor }) => {
    const store = new Store();
    const account = await accountReads.findAccount(store, Number(params.id));
    if (!account) throw HttpError.notFound("That account does not exist.");
    if (actor.role === "collector") {
      const holder = account.customer_id !== null
        ? (await store.customersById()).get(account.customer_id)
        : (await store.groupsById()).get(account.group_id!);
      if (account.collector_id !== actor.id && holder?.collectorId !== actor.id) throw notYours();
    }
    return account;
  })),
  post("/accounts", admin(async ({ input, actor }) => {
    const result = await accounts.openAccount({
      product: input.required("product"),
      customerId: input.optionalInt("customer_id"),
      groupId: input.optionalInt("group_id"),
      termMonths: input.optionalInt("term_months") ?? 0,
      targetAmount: input.optionalInt("target_amount"),
      principal: input.optionalInt("principal") ?? 0,
      packageId: input.optionalInt("package_id"),
      collectorId: input.optionalInt("collector_id"),
      openedOn: input.string("opened_on"),
      note: input.string("note"),
    }, actor.id);
    return created({ ...result, account: await accountReads.findAccount(new Store(), result.id) });
  })),
  patch("/accounts/:id", admin(async ({ params, input, actor }) => {
    const id = Number(params.id);
    const sent = (key: string) => input.value(key) !== undefined && input.value(key) !== null;
    await accounts.updateAccount(id, {
      ...(sent("target_amount") ? { targetAmount: input.requiredInt("target_amount", 1) } : {}),
      ...(sent("collector_id") ? { collectorId: input.optionalInt("collector_id") } : {}),
      ...(sent("note") ? { note: input.string("note") } : {}),
    }, actor.id);
    return accountReads.findAccount(new Store(), id);
  })),
  post("/accounts/:id/close", admin(async ({ params, input, actor }) => {
    const id = Number(params.id);
    const result = await accounts.closeAccount(id, actor.id, flag(input.value("allow_early")));
    return { ...result, account: await accountReads.findAccount(new Store(), id) };
  })),
  post("/accounts/:id/roll-over", admin(async ({ params, input, actor }) => {
    const result = await accounts.rollOver(Number(params.id), actor.id, input.optionalInt("term_months"));
    return { ...result, account: await accountReads.findAccount(new Store(), result.account_id) };
  })),
  post("/accounts/:id/cancel", admin(async ({ params, actor }) => {
    await accounts.cancelAccount(Number(params.id), actor.id);
    return { removed: true };
  })),

  // ---------- groups ----------
  get("/groups", signedIn(async ({ input, actor }) => {
    const store = new Store();
    const found = await groupReads.listGroups(store, {
      status: input.query("status"),
      marketId: input.queryInt("market_id"),
      search: input.query("search"),
    });
    return {
      groups: actor.role === "collector" ? found.filter((g) => g.collector_id === actor.id) : found,
      counts: await groupReads.groupCounts(store),
    };
  })),
  get("/groups/:id", signedIn(async ({ params, actor }) => {
    const group = await groupReads.findGroup(new Store(), Number(params.id));
    if (!group) throw HttpError.notFound("That group does not exist.");
    if (actor.role === "collector" && group.collector_id !== actor.id) throw notYours();
    return group;
  })),
  post("/groups", admin(async ({ input, actor }) => {
    const result = await groups.createGroup({
      name: input.required("name"),
      kind: input.string("kind"),
      marketId: input.optionalInt("market_id"),
      contactName: input.string("contact_name"),
      contactPhone: input.string("contact_phone"),
      collectorId: input.optionalInt("collector_id"),
      status: input.string("status"),
    }, actor.id);
    return created({ ...result, group: await groupReads.findGroup(new Store(), result.id) });
  })),
  patch("/groups/:id", admin(async ({ params, input, actor }) => {
    const changes: groups.GroupChanges = {};
    const sent = (key: string) => input.value(key) !== undefined && input.value(key) !== null;
    for (const key of ["name", "kind", "contact_name", "contact_phone"] as const) {
      if (sent(key)) changes[key] = input.string(key);
    }
    for (const key of ["market_id", "collector_id"] as const) {
      if (sent(key)) changes[key] = input.optionalInt(key);
    }
    await groups.updateGroup(Number(params.id), changes, actor.id);
    return groupReads.findGroup(new Store(), Number(params.id));
  })),
  post("/groups/:id/status", admin(async ({ params, input, actor }) => {
    await groups.setGroupStatus(Number(params.id), input.required("status"), actor.id);
    return groupReads.findGroup(new Store(), Number(params.id));
  })),
  post("/groups/:id/members", admin(async ({ params, input, actor }) => {
    const id = Number(params.id);
    await groups.addMember(id, input.requiredInt("customer_id", 1), input.string("role") ?? "member", actor.id);
    return created(await groupReads.findGroup(new Store(), id));
  })),
  del("/groups/:id/members/:customerId", admin(async ({ params, actor }) => {
    await groups.removeMember(Number(params.id), Number(params.customerId), actor.id);
    return groupReads.findGroup(new Store(), Number(params.id));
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
  get("/staff/:id", admin(async ({ params }) => {
    const store = new Store();
    const id = Number(params.id);
    const member = await staffReads.findStaffRow(store, id);
    if (!member) throw HttpError.notFound("That staff member does not exist.");
    return { ...member, postings: await postingReads.listPostings(store, { collectorId: id, limit: 10 }) };
  })),
  post("/staff", superAdmin(async ({ input, actor }) => {
    const photo = await photoFrom(input, "staff");
    try {
      return created(await staff.createStaff({
        fullName: input.required("full_name"),
        phone: input.required("phone"),
        role: input.oneOf("role", ["super_admin", "admin", "collector"]),
        email: input.required("email"),
        marketId: input.optionalInt("market_id"),
        dailyTarget: input.optionalInt("daily_target") ?? 0,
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
      accountId: input.queryInt("account"),
      product: input.query("product"),
      date: input.query("date"),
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
      accountId: input.requiredInt("account_id", 1),
      customerId: input.optionalInt("customer_id"),
      collectorId: byCollector ? actor.id : (input.optionalInt("collector_id") ?? actor.id),
      amount: input.requiredInt("amount", 1),
      method: input.oneOf("method", ["cash", "transfer"]) ?? "cash",
      channel: input.oneOf("channel", ["collector", "office", "transfer"]) ?? (byCollector ? "collector" : "office"),
      // A collector's device may run ahead; the office may date an entry as it needs.
      postedAt: byCollector || sentTime === null ? takenAt(sentTime) : parseWhen(sentTime)!,
      note: input.string("note"),
      reference: input.string("reference"),
    }, actor.id));
  })),
  post("/postings/:id/approve", admin(async ({ params, actor }) => {
    await savings.approve(Number(params.id), actor.id);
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

  // ---------- money out ----------
  get("/withdrawals", admin(async ({ input }) => {
    const store = new Store();
    return {
      withdrawals: await money.listWithdrawals(store, input.query("status")),
      counts: await money.withdrawalCounts(store),
      waiting_on_notice: await money.waitingOnNotice(store),
      interest_due: await money.interestDue(store),
    };
  })),
  post("/withdrawals", admin(async ({ input, actor }) => created(await withdrawals.requestWithdrawal({
    accountId: input.requiredInt("account_id", 1),
    amount: input.requiredInt("amount", 1),
    method: input.oneOf("method", ["cash", "transfer"]) ?? "cash",
    bankName: input.string("bank_name"),
    bankAccountNo: input.string("account_no"),
    allowEarly: flag(input.value("allow_early")),
  }, actor.id)))),
  ...(["approve", "decline", "pay", "reopen"] as const).map((action) =>
    // Deciding a payout is gated by the roles matrix, not just by being an admin.
    post(`/withdrawals/:id/${action}`, staffRoute({ roles: ADMIN, permission: "approve_withdrawals" },
      async ({ params, actor }) => {
        const id = Number(params.id);
        if (action === "approve") await withdrawals.decide(id, "approved", actor.id);
        else if (action === "decline") await withdrawals.decide(id, "declined", actor.id);
        else if (action === "pay") await withdrawals.pay(id, actor.id);
        else await withdrawals.reopen(id, actor.id);
        return money.findWithdrawal(new Store(), id);
      }))),

  // ---------- remittance ----------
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
  post("/remittances/:id/decide", admin(async ({ params, input, actor }) => {
    const id = Number(params.id);
    await remittances.decideRemittance(
      id, input.oneOf("status", ["confirmed", "short", "disputed"]), actor.id, input.string("note"));
    return money.findRemittance(new Store(), (r) => r.id === id);
  })),

  // ---------- food baskets ----------
  get("/packages", signedIn(async ({ input, actor }) => {
    const store = new Store();
    let held = await catalogue.subscriptions(store, { status: input.query("status") });
    if (actor.role === "collector") {
      const savers = await store.customersById();
      held = held.filter((s) => savers.get(s.customer_id!)?.collectorId === actor.id);
    }
    return {
      packages: await catalogue.listPackages(store, input.query("active") === "1"),
      subscriptions: held,
      held: await catalogue.heldForPackages(store),
      ready: await catalogue.readyCount(store),
      cash_out_fee: 0,
    };
  })),
  post("/packages", superAdmin(async ({ input, actor }) => created(await packages.createPackage(input.all(), actor.id)))),
  patch("/packages/:id", superAdmin(async ({ params, input, actor }) => {
    await packages.updatePackage(Number(params.id), input.all(), actor.id);
    return (await catalogue.listPackages(new Store())).find((p) => p.id === Number(params.id)) ?? null;
  })),
  // Only the office opens accounts, so a collector cannot put a saver on a basket.
  post("/baskets", admin(async ({ input, actor }) => created(await packages.subscribe(
    input.requiredInt("customer_id", 1),
    input.requiredInt("package_id", 1),
    actor.id,
    input.string("started_on"),
  )))),
  post("/baskets/:id/deliver", admin(async ({ params, actor }) => {
    await packages.deliver(Number(params.id), actor.id);
    return catalogue.findSubscription(new Store(), Number(params.id));
  })),
  post("/baskets/:id/cash-out", admin(async ({ params, actor }) => {
    const id = Number(params.id);
    const result = await packages.cashOut(id, actor.id);
    return { ...result, subscription: await catalogue.findSubscription(new Store(), id) };
  })),
  post("/baskets/:id/cancel", admin(async ({ params, actor }) => {
    await packages.cancel(Number(params.id), actor.id);
    return { removed: true };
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
    // The rate comes from the product, so any interest_rate sent is ignored.
    product: input.string("product") ?? "micro_credit",
    customerId: input.optionalInt("customer_id"),
    groupId: input.optionalInt("group_id"),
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
    const mine = (customerId: number | null) => {
      const saver = customerId === null ? undefined : savers.get(customerId);
      return saver?.collectorId === actor.id ? saver : null;
    };
    const due = (await money.listWithdrawals(store, "approved")).filter((w) => w.payable_now).reverse();
    const basket = (await store.products()).find((p) => p.code === "food_basket");
    const catalogueById = await store.packagesById();
    const ready = (await store.accounts())
      .filter((a) => a.productId === basket?.id && a.status === "matured" && a.packageId !== null)
      .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt) || a.id - b.id);
    return {
      withdrawals: due.flatMap((w) => {
        const saver = mine(w.customer_id);
        // What the saver collects: balance plus interest, nothing off.
        return saver
          ? [{ id: w.id, reference: w.reference, customer: saver.fullName, stall: saver.stall, amount: w.payout }]
          : [];
      }),
      packages: ready.flatMap((a) => {
        const saver = mine(a.customerId);
        const held = catalogueById.get(a.packageId!);
        return saver && held
          ? [{ id: a.id, customer: saver.fullName, stall: saver.stall, package: held.name, items: held.items.length }]
          : [];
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
    if (!Array.isArray(queued)) throw HttpError.badRequest("Send the queued postings as a list.");
    if (queued.length > 200) throw HttpError.badRequest("Send at most 200 postings in one batch.");
    const entries = queued.map(object).filter((entry) => entry !== null);
    const result = await syncPostings(entries, actor.id);
    return { ...result, round: (await snapshot(new Store(), actor.id, today())).round };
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
