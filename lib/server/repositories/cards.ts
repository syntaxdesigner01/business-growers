import "server-only";
import { availableNow, boxesRemaining, commissionCharged, grossPaid, payableOnCompletion } from "../cards";
import { postings } from "../data/refs";
import { countBy, matches, sum, type Store } from "../data/store";
import { stands, type Card, type Posting } from "../data/types";
import { isId } from "../validate";

// What savers hold. Every row carries its daily amount, how many boxes are filled and what
// could be taken off it today, so a screen never works the co-op's day out for itself.

export const isOpen = (card: Card) => card.status === "active" || card.status === "completed";

export interface CardFilters {
  status?: string | null;
  customerId?: number | null;
  collectorId?: number | null;
  /** Cards this close to their last box, for the office's "finishing soon" list. */
  completingIn?: number | null;
  search?: string | null;
}

async function shape(store: Store, card: Card) {
  const customer = (await store.customersById()).get(card.customerId);
  const market = customer ? (await store.marketsById()).get(customer.marketId) : undefined;
  const collector = card.collectorId === null ? undefined : (await store.staffById()).get(card.collectorId);

  return {
    id: card.id,
    card_no: card.cardNo,
    holder: customer?.fullName ?? null,
    holder_code: customer?.code ?? null,
    customer_id: card.customerId,
    market: market?.name ?? null,
    collector: collector?.fullName ?? null,
    collector_id: card.collectorId,
    daily_amount: card.dailyAmount,
    cycle_days: card.cycleDays,
    days_paid: card.daysPaid,
    days_left: boxesRemaining(card),
    paid_in: grossPaid(card),
    commission: commissionCharged(card),
    commission_taken: card.commissionTakenAt !== null,
    withdrawn: card.withdrawnAmount,
    available: availableNow(card),
    payout_at_completion: payableOnCompletion(card),
    progress: Math.min(100, Math.round((card.daysPaid / card.cycleDays) * 100)),
    opened_on: card.openedOn,
    completed_on: card.completedOn,
    rolled_from: card.rolledFromCardId,
    rolled_to: card.rolledToCardId,
    status: card.status,
    last_paid: card.lastPaidAt,
    note: card.note,
  };
}

export type CardRow = Awaited<ReturnType<typeof shape>>;

export async function listCards(store: Store, filters: CardFilters = {}): Promise<CardRow[]> {
  let found = await store.cards();
  const { status, customerId, collectorId, completingIn, search } = filters;
  if (status) found = found.filter((card) => card.status === status);
  if (customerId) found = found.filter((card) => card.customerId === customerId);
  if (collectorId) found = found.filter((card) => card.collectorId === collectorId);
  if (completingIn) {
    found = found.filter((card) => card.status === "active" && boxesRemaining(card) <= completingIn);
  }
  // Closest to finishing first, then newest.
  const ordered = [...found].sort((a, b) => boxesRemaining(a) - boxesRemaining(b) || b.id - a.id);
  let rows = await Promise.all(ordered.map((card) => shape(store, card)));
  if (search) rows = rows.filter((row) => matches(search, row.card_no, row.holder, row.holder_code));
  return rows;
}

/** One card with its latest postings. */
export async function findCard(store: Store, id: number) {
  const card = isId(id) ? (await store.cardsById()).get(id) : undefined;
  if (!card) return null;
  const latest = await postings()
    .where("cardId", "==", id)
    .orderBy("postedAt", "desc")
    .orderBy("id", "desc")
    .limit(50)
    .get();
  const staff = await store.staffById();
  return {
    ...(await shape(store, card)),
    postings: latest.docs.map((doc) => {
      const p = doc.data();
      return {
        id: p.id,
        reference: p.reference,
        days: p.days,
        amount: p.amount,
        method: p.method,
        channel: p.channel,
        posted_at: p.postedAt,
        status: p.status,
        collector: staff.get(p.collectorId)?.fullName ?? null,
      };
    }),
  };
}

/**
 * The card as the saver's paper card looks: one entry per box, in order, saying which posting
 * filled it, when and by whom. A box a pending posting is waiting on shows as pending — it is
 * spoken for, but not yet marked.
 */
export async function boxesOf(store: Store, id: number) {
  const card = isId(id) ? (await store.cardsById()).get(id) : undefined;
  if (!card) return null;
  const found = await postings().where("cardId", "==", id).orderBy("postedAt", "asc").orderBy("id", "asc").get();
  const staff = await store.staffById();

  const boxes: {
    box: number;
    status: "filled" | "pending" | "empty";
    posting_id: number | null;
    reference: string | null;
    posted_at: string | null;
    collector: string | null;
  }[] = [];
  for (const doc of found.docs) {
    const p = doc.data();
    if (!stands(p.status)) continue;
    for (let i = 0; i < p.days && boxes.length < card.cycleDays; i += 1) {
      boxes.push({
        box: boxes.length + 1,
        status: p.status === "approved" ? "filled" : "pending",
        posting_id: p.id,
        reference: p.reference,
        posted_at: p.postedAt,
        collector: staff.get(p.collectorId)?.fullName ?? null,
      });
    }
  }
  while (boxes.length < card.cycleDays) {
    boxes.push({ box: boxes.length + 1, status: "empty", posting_id: null, reference: null, posted_at: null, collector: null });
  }
  // The same postings as a list, newest first — the boxes say which day, this says what was
  // handed over and by whom. A reversal shows here but fills no box.
  // Named `marked`, not `postings`: that name is the collection ref this function calls above.
  const marked = found.docs
    .map((doc) => doc.data() as Posting)
    .sort((a, b) => b.postedAt.localeCompare(a.postedAt) || b.id - a.id)
    .map((p) => ({
      id: p.id,
      reference: p.reference,
      days: p.days,
      amount: p.amount,
      posted_at: p.postedAt,
      status: p.status,
      collector: staff.get(p.collectorId)?.fullName ?? null,
    }));
  return { ...(await shape(store, card)), boxes, postings: marked };
}

/** The cards a collector can mark, by saver, so the app can ask "which card?". */
export async function cardsForRound(store: Store, collectorId: number) {
  const customers = await store.customersById();
  const open = (await store.cards())
    .filter((card) => {
      const customer = customers.get(card.customerId);
      return card.status === "active" && customer?.collectorId === collectorId && customer.status === "active";
    })
    .sort((a, b) => boxesRemaining(a) - boxesRemaining(b) || a.id - b.id);

  const byCustomer = new Map<number, CardRow[]>();
  for (const card of open) {
    byCustomer.set(card.customerId, [...(byCustomer.get(card.customerId) ?? []), await shape(store, card)]);
  }
  return byCustomer;
}

export async function cardCounts(store: Store) {
  const counts = countBy(await store.cards(), { active: 0, completed: 0, closed: 0, cancelled: 0 });
  return { ...counts, total: sum(Object.values(counts), (n) => n) };
}

/** What the co-op is holding for savers: paid in, less its day, less what has gone out. */
export const heldTotal = async (store: Store) => sum((await store.cards()).filter(isOpen), availableNow);

/** What the co-op has earned, for the month or for all time. */
export async function commissionTotal(store: Store, month?: string) {
  const rows = (await store.cards()).filter((card) => card.commissionTakenAt !== null);
  const wanted = month ? rows.filter((card) => card.commissionTakenAt!.startsWith(month)) : rows;
  return { amount: sum(wanted, (card) => card.commissionAmount), cards: wanted.length };
}
