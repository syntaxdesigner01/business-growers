import "server-only";
import { HttpError } from "../api/errors";
import * as refs from "../data/refs";
import { stands, type Method, type RemittanceStatus } from "../data/types";
import { transaction } from "../data/tx";
import { reference } from "../ids";
import { isDate, now, today } from "../time";
import { isId, text, whole } from "../validate";

// "Hand in cash": a collector closes their round, the office confirms what arrived.

const { byId } = refs;

/** `expected` is added up from the round itself, never taken from the device. */
export async function handIn(
  collectorId: number,
  handedIn: number,
  method: Method,
  date: string | null,
  note: string | null,
) {
  const roundDate = date ?? today();
  if (!isDate(roundDate)) throw HttpError.badRequest("That round date is not a date.");
  const amount = whole(handedIn) ?? 0;

  return transaction(async (tx) => {
    // The document name is the round, so there can only ever be one hand-in for it.
    const slot = refs.remittances().doc(`${collectorId}_${roundDate}`);
    if (await tx.get(slot)) throw HttpError.conflict("You already handed in cash for this round.");
    const collector = (await tx.get(byId(refs.staff, collectorId)))!;
    if (collector.marketId === null) {
      throw HttpError.badRequest("You are not assigned to a market yet. Talk to the office.");
    }
    const round = await tx.query(
      refs.postings().where("collectorId", "==", collectorId).where("postedDay", "==", roundDate),
    );
    const expected = round.reduce((total, p) => total + (stands(p.status) ? p.amount : 0), 0);

    const id = await tx.next("remittances");
    const ref = reference("REM", roundDate);
    tx.create(slot, {
      id,
      reference: ref,
      collectorId,
      marketId: collector.marketId,
      roundDate,
      expected,
      handedIn: amount,
      method,
      status: "pending",
      confirmedBy: null,
      confirmedAt: null,
      note: text(note),
      createdAt: now(),
    });
    tx.audit(collectorId, "remittance.hand_in", `remittance:${id}`, {
      reference: ref,
      expected,
      handed_in: amount,
    });
    return { id, reference: ref, expected, handed_in: amount };
  });
}

/** The office counted the cash. Short or disputed rounds stay on the record. */
export async function decideRemittance(id: number, status: string | null, actorId: number, note: string | null) {
  if (status !== "confirmed" && status !== "short" && status !== "disputed") {
    throw HttpError.badRequest("Unknown remittance status.");
  }
  const kept = text(note);
  await transaction(async (tx) => {
    const [found] = isId(id) ? await tx.query(refs.remittances().where("id", "==", id).limit(1)) : [];
    if (!found) throw HttpError.notFound("That remittance does not exist.");
    if (found.status !== "pending") throw HttpError.conflict("That remittance was already settled.");
    tx.update(refs.remittances().doc(`${found.collectorId}_${found.roundDate}`), {
      status: status as RemittanceStatus,
      confirmedBy: actorId,
      confirmedAt: now(),
      note: kept ?? found.note,
    });
    tx.audit(actorId, `remittance.${status}`, `remittance:${id}`, {
      reference: found.reference,
      difference: found.handedIn - found.expected,
    });
  });
}
