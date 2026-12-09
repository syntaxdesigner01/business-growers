import "server-only";
import { HttpError } from "../api/errors";
import * as refs from "../data/refs";
import type { MessageChannel } from "../data/types";
import { transaction } from "../data/tx";
import { record } from "../mail/queue";
import { text } from "../validate";

// SMS and email the office sends. SMS has no provider yet, so SMS and WhatsApp only queue.
// Email ('in_app') is sent when the audience is one person with an address on file; whole
// markets and all savers stay queued.

const { byId } = refs;
const SMS_UNIT = 160; // an SMS is charged per 160 characters

interface Audience {
  recipients: number;
  email: string | null;
}

async function resolve(audience: string): Promise<Audience> {
  const count = async (query: FirebaseFirestore.Query) => (await query.count().get()).data().count;
  if (audience === "all_savers") {
    return { recipients: await count(refs.customers().where("status", "==", "active")), email: null };
  }
  const match = /^(customer|market|staff):(\d{1,15})$/.exec(audience);
  if (!match) throw HttpError.badRequest("Pick who the message is going to.");
  const [, kind, digits] = match;
  const id = Number(digits);

  if (kind === "market") {
    const savers = refs.customers().where("marketId", "==", id).where("status", "==", "active");
    return { recipients: await count(savers), email: null };
  }
  if (kind === "customer") {
    const customer = (await byId(refs.customers, id).get()).data();
    return { recipients: customer ? 1 : 0, email: customer?.email ?? null };
  }
  const staff = (await byId(refs.staff, id).get()).data();
  const present = staff && !staff.deletedAt;
  return { recipients: present ? 1 : 0, email: present ? staff.email : null };
}

/** "This will reach 412 savers", before anything is sent. */
export const audienceSize = async (audience: string) => (await resolve(audience)).recipients;

export async function queueMessage(channel: MessageChannel, audience: string, body: string, actorId: number) {
  const written = text(body, 5000);
  if (written === null) throw HttpError.badRequest("Write the message first.");
  const { recipients, email } = await resolve(audience);
  if (recipients === 0) throw HttpError.badRequest("That audience has nobody in it.");
  const units = channel === "sms" ? Math.ceil([...written].length / SMS_UNIT) * recipients : recipients;

  const id = await transaction(async (tx) =>
    record(tx, {
      channel,
      audience,
      body: written,
      actorId,
      recipients,
      units,
      send: channel === "in_app" && email
        ? { to: email, mail: { subject: "Business Growers", text: written, html: "" } }
        : null,
    }),
  );
  return { id, recipients, units };
}
