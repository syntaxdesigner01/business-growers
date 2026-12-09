import "server-only";
import { compareText, type Store } from "../data/store";

const ORDER = ["chair", "secretary", "treasurer", "member"];

/** A group's current members, chair first. */
export async function groupMembers(store: Store, groupId: number) {
  const group = (await store.groupsById()).get(groupId);
  const customers = await store.customersById();
  return Object.entries(group?.members ?? {})
    .filter(([id, member]) => member.leftOn === null && customers.has(Number(id)))
    .map(([id, member]) => {
      const customer = customers.get(Number(id))!;
      return {
        customer_id: customer.id,
        code: customer.code,
        name: customer.fullName,
        phone: customer.phone,
        role: member.role,
        joined_on: member.joinedOn,
      };
    })
    .sort((a, b) => ORDER.indexOf(a.role) - ORDER.indexOf(b.role) || compareText(a.name, b.name));
}
