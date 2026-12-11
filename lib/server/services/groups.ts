import "server-only";
import { HttpError } from "../api/errors";
import * as refs from "../data/refs";
import type { Group, GroupRole, GroupStatus } from "../data/types";
import { transaction, type Tx } from "../data/tx";
import { code } from "../ids";
import { now, today } from "../time";
import { isId, mustExist, text } from "../validate";

// A group saves together as one corporate account. It holds accounts exactly as a saver does;
// the member list is a roster for the record, not a ledger.

const { byId, unique } = refs;
const STATUSES: GroupStatus[] = ["pending", "active", "paused", "closed"];
const ROLES: GroupRole[] = ["member", "chair", "secretary", "treasurer"];

export async function lockGroup(tx: Tx, id: number): Promise<Group> {
  const group = isId(id) ? await tx.get(byId(refs.groups, id)) : null;
  if (!group) throw HttpError.notFound("That group does not exist.");
  return group;
}

function kindOf(value: string | null): Group["kind"] {
  if (value === null || value === "corporate") return "corporate";
  if (value === "association") return "association";
  throw HttpError.badRequest("That could not be saved. Check the details and try again.");
}

export interface NewGroup {
  name: string;
  kind: string | null;
  marketId: number | null;
  contactName: string | null;
  contactPhone: string | null;
  collectorId: number | null;
  status: string | null;
}

export async function createGroup(data: NewGroup, actorId: number) {
  const name = text(data.name, 120);
  if (name === null) throw HttpError.badRequest("Give the group a name.");
  const status = (data.status ?? "pending") as GroupStatus;
  if (!STATUSES.includes(status)) throw HttpError.badRequest("That is not a status a group can be in.");

  return transaction(async (tx) => {
    const key = unique("group-name", name);
    if (await tx.get(key)) throw HttpError.conflict("There is already a group with that name.");
    if (data.marketId !== null) await mustExist(tx, byId(refs.markets, data.marketId));
    if (data.collectorId !== null) await mustExist(tx, byId(refs.staff, data.collectorId));

    const id = await tx.next("saving_groups");
    const groupCode = code("G", await tx.next("group_codes"));
    const stamp = now();
    tx.create(key, { groupId: id });
    tx.create(byId(refs.groups, id), {
      id,
      code: groupCode,
      name,
      kind: kindOf(data.kind),
      marketId: data.marketId,
      contactName: text(data.contactName, 120),
      contactPhone: text(data.contactPhone, 20),
      collectorId: data.collectorId,
      status,
      approvedBy: status === "active" ? actorId : null,
      approvedAt: status === "active" ? stamp : null,
      createdAt: stamp,
      members: {},
    });
    tx.audit(actorId, "group.create", `group:${id}`, { group_code: groupCode, name });
    return { id, group_code: groupCode };
  });
}

export interface GroupChanges {
  name?: string | null;
  kind?: string | null;
  contact_name?: string | null;
  contact_phone?: string | null;
  market_id?: number | null;
  collector_id?: number | null;
}

export async function updateGroup(id: number, changes: GroupChanges, actorId: number): Promise<void> {
  const patch: Partial<Group> = {};
  if ("name" in changes) {
    const name = text(changes.name, 120);
    if (name === null) throw HttpError.badRequest("Give the group a name.");
    patch.name = name;
  }
  if ("kind" in changes) patch.kind = kindOf(changes.kind ?? null);
  if ("contact_name" in changes) patch.contactName = text(changes.contact_name, 120);
  if ("contact_phone" in changes) patch.contactPhone = text(changes.contact_phone, 20);
  if ("market_id" in changes) patch.marketId = changes.market_id ?? null;
  if ("collector_id" in changes) patch.collectorId = changes.collector_id ?? null;

  await transaction(async (tx) => {
    const group = await lockGroup(tx, id);
    if (Object.keys(patch).length === 0) return;
    if (patch.marketId) await mustExist(tx, byId(refs.markets, patch.marketId));
    if (patch.collectorId) await mustExist(tx, byId(refs.staff, patch.collectorId));
    if (patch.name && unique("group-name", patch.name).path !== unique("group-name", group.name).path) {
      const key = unique("group-name", patch.name);
      if (await tx.get(key)) throw HttpError.conflict("There is already a group with that name.");
      tx.create(key, { groupId: id });
      tx.delete(unique("group-name", group.name));
    }
    tx.update(byId(refs.groups, id), patch);
    tx.audit(actorId, "group.update", `group:${id}`, Object.keys(changes));
  });
}

/** Verify a group, pause it, or close it. A group must be active to hold an account. */
export async function setGroupStatus(id: number, status: string, actorId: number): Promise<void> {
  if (!STATUSES.includes(status as GroupStatus)) {
    throw HttpError.badRequest("That is not a status a group can be in.");
  }
  await transaction(async (tx) => {
    const group = await lockGroup(tx, id);
    if (status === "closed") {
      const held = await tx.query(refs.accounts().where("groupId", "==", id));
      if (held.some((account) => account.status === "active" || account.status === "matured")) {
        throw HttpError.conflict("Close the group's accounts before closing the group.");
      }
    }
    tx.update(byId(refs.groups, id), {
      status: status as GroupStatus,
      approvedBy: status === "active" ? actorId : group.approvedBy,
      approvedAt: status === "active" ? now() : group.approvedAt,
    });
    tx.audit(actorId, `group.${status}`, `group:${id}`, { group_code: group.code });
  });
}

/** Add a saver to the roster. A group has only one chair, one secretary and one treasurer. */
export async function addMember(groupId: number, customerId: number, role: string, actorId: number): Promise<void> {
  await transaction(async (tx) => {
    const group = await lockGroup(tx, groupId);
    if (!ROLES.includes(role as GroupRole)) throw HttpError.badRequest("That is not a role in a group.");
    const customer = isId(customerId) ? await tx.get(byId(refs.customers, customerId)) : null;
    if (!customer) throw HttpError.notFound("That saver does not exist.");
    if (customer.status === "declined") {
      throw HttpError.badRequest("That saver was declined, so they cannot join a group.");
    }
    const existing = group.members[String(customerId)];
    if (existing && existing.leftOn === null) {
      throw HttpError.conflict(`${customer.fullName} is already in this group.`);
    }
    if (role !== "member") {
      const taken = Object.entries(group.members).some(
        ([member, held]) => held.role === role && held.leftOn === null && member !== String(customerId),
      );
      if (taken) throw HttpError.conflict(`This group already has a ${role}.`);
    }
    // Re-joining overwrites the old entry rather than writing a second one.
    tx.update(byId(refs.groups, groupId), {
      members: {
        ...group.members,
        [String(customerId)]: { role: role as GroupRole, joinedOn: today(), leftOn: null, addedBy: actorId },
      },
    });
    tx.audit(actorId, "group.add_member", `group:${groupId}`, {
      group_code: group.code,
      customer: customer.fullName,
      role,
    });
  });
}

/** Marks a member as having left. The entry stays, so the history of who was in reads true. */
export async function removeMember(groupId: number, customerId: number, actorId: number): Promise<void> {
  await transaction(async (tx) => {
    const group = await lockGroup(tx, groupId);
    const member = group.members[String(customerId)];
    if (!member || member.leftOn !== null) throw HttpError.notFound("That saver is not in this group.");
    tx.update(byId(refs.groups, groupId), {
      members: { ...group.members, [String(customerId)]: { ...member, leftOn: today() } },
    });
    tx.audit(actorId, "group.remove_member", `group:${groupId}`, { group_code: group.code, customer: customerId });
  });
}
