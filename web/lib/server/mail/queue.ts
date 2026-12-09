import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { audit } from "../audit";
import { db } from "../db";
import type { Staff } from "../staff/staff";
import { defer } from "./defer";
import { isMailConfigured, sendMail } from "./mailer";
import type { Mail } from "./templates";

/** Wrap every PIN or link token in this: it is shown in the email and nowhere else. */
export type Secret = (value: string) => string;

/**
 * Records an email to a staff member and sends it after the response.
 *
 * The office can read stored messages on the Communication screen, so the stored copy is
 * built a second time with each secret replaced by "[hidden]".
 */
export async function emailStaff(staff: Staff, build: (secret: Secret) => Mail, actorId: number): Promise<void> {
  const mail = build((value) => value);
  const audience = `staff:${staff.id}`;
  const ref = db().collection("messages").doc();

  await db().runTransaction(async (transaction) => {
    transaction.create(ref, {
      channel: "in_app",
      audience,
      body: build(() => "[hidden]").text,
      sentBy: actorId,
      status: "queued",
      units: 1,
      createdAt: FieldValue.serverTimestamp(),
    });
    audit(transaction, actorId, "message.queue", `message:${ref.id}`, { channel: "in_app", audience, recipients: 1 });
  });

  if (!isMailConfigured()) return;
  defer(async () => {
    const sent = await sendMail(staff.email, mail.subject, mail.text, mail.html);
    await ref.update({ status: sent ? "sent" : "failed" });
  });
}
