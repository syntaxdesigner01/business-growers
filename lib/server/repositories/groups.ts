import "server-only";
import { postings } from "../data/refs";
import { compareText, countBy, matches, sum, type Store } from "../data/store";
import type { Group } from "../data/types";
import { isId } from "../validate";
import { isOpen, listAccounts } from "./accounts";
import { groupMembers } from "./roster";

async function shape(store: Store, group: Group) {
  const held = (await store.accounts()).filter((a) => a.groupId === group.id && isOpen(a));
  return {
    id: group.id,
    code: group.code,
    name: group.name,
    kind: group.kind,
    market: group.marketId === null ? null : ((await store.marketsById()).get(group.marketId)?.name ?? null),
    market_id: group.marketId,
    contact_name: group.contactName,
    contact_phone: group.contactPhone,
    collector: group.collectorId === null ? null : ((await store.staffById()).get(group.collectorId)?.fullName ?? null),
    collector_id: group.collectorId,
    status: group.status,
    members: Object.values(group.members).filter((m) => m.leftOn === null).length,
    accounts: held.length,
    balance: sum(held, (a) => a.balance),
    created_at: group.createdAt,
  };
}

export async function listGroups(
  store: Store,
  { status, marketId, search }: { status?: string | null; marketId?: number | null; search?: string | null } = {},
) {
  let found = await store.groups();
  if (status) found = found.filter((g) => g.status === status);
  if (marketId) found = found.filter((g) => g.marketId === marketId);
  if (search) found = found.filter((g) => matches(search, g.name, g.code, g.contactName));
  return Promise.all([...found].sort((a, b) => compareText(a.name, b.name)).map((g) => shape(store, g)));
}

/**
 * What each member has handed in, and what came in with nobody named. The group owns the
 * money either way; this only says who brought it.
 */
async function contributions(groupId: number) {
  const approved = await postings().where("groupId", "==", groupId).where("status", "==", "approved").get();
  const members: Record<number, number> = {};
  let unattributed = 0;
  for (const doc of approved.docs) {
    const p = doc.data();
    if (p.customerId === null) unattributed += p.amount;
    else members[p.customerId] = (members[p.customerId] ?? 0) + p.amount;
  }
  // The screens were built against PHP, which sent an empty map as [].
  return { members: Object.keys(members).length ? members : [], unattributed };
}

export async function findGroup(store: Store, id: number) {
  const group = isId(id) ? (await store.groupsById()).get(id) : undefined;
  if (!group) return null;
  return {
    ...(await shape(store, group)),
    roster: await groupMembers(store, id),
    accounts_held: await listAccounts(store, { groupId: id }),
    contributions: await contributions(id),
  };
}

export async function groupCounts(store: Store) {
  const counts = countBy(await store.groups(), { pending: 0, active: 0, paused: 0, closed: 0 });
  return { ...counts, total: sum(Object.values(counts), (n) => n) };
}
