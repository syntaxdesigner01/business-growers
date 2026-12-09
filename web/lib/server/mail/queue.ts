import "server-only";
import { byId, messages } from "../data/refs";
import type { MessageChannel, Staff } from "../data/types";
import { transaction, type Tx } from "../data/tx";
import { bigId } from "../ids";
import { now } from "../time";
import { defer } from "./defer";
import { isMailConfigured, sendMail } from "./mailer";
import type { Mail } from "./templates";

/** Wrap every PIN or link token in this: it is shown in the email and nowhere else. */
export type Secret = (value: string) => string;

interface Queued {
  channel: MessageChannel;
  audience: string;
  body: string;
  actorId: number;
  recipients: number;
  units: number;
  /** Set to email it after the change is saved. SMS has no provider yet, so it only queues. */
  send?: { to: string; mail: Mail } | null;
}

/** Records one message with its audit entry, as part of the caller's unit of work. */
export function record(tx: Tx, message: Queued): number {
  const id = bigId();
  const { channel, audience, body, actorId, recipients, units, send } = message;
  tx.create(byId(messages, id), {
    id, channel, audience, body, sentBy: actorId, status: "queued", units, createdAt: now(),
  });
  tx.audit(actorId, "message.queue", `message:${id}`, { channel, audience, recipients });

  if (send && isMailConfigured()) {
    // Never inside the transaction: it talks to a mail server, and the work may be retried.
    tx.afterCommit(() =>
      defer(async () => {
        const sent = await sendMail(send.to, send.mail.subject, send.mail.text, send.mail.html);
        await byId(messages, id).update({ status: sent ? "sent" : "failed" });
      }),
    );
  }
  return id;
}

/**
 * One email to one person. The office can read stored messages on the Communication screen,
 * so the stored copy is built a second time with each secret replaced by "[hidden]".
 */
export function queueEmail(
  tx: Tx,
  { audience, to, actorId }: { audience: string; to: string | null; actorId: number },
  build: (secret: Secret) => Mail,
): void {
  record(tx, {
    channel: "in_app",
    audience,
    body: build(() => "[hidden]").text,
    actorId,
    recipients: 1,
    units: 1,
    send: to ? { to, mail: build((value) => value) } : null,
  });
}

export async function emailStaff(staff: Staff, build: (secret: Secret) => Mail, actorId: number): Promise<void> {
  await transaction(async (tx) => {
    queueEmail(tx, { audience: `staff:${staff.id}`, to: staff.email, actorId }, build);
  });
}
