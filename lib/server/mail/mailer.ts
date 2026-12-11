import "server-only";
import { createTransport } from "nodemailer";
import { env } from "../env";

export const isMailConfigured = () => Boolean(env().MAIL_HOST);

/** True if the mail server accepted the message. Never throws. */
export async function sendMail(to: string, subject: string, text: string, html?: string): Promise<boolean> {
  const config = env();
  if (!config.MAIL_HOST) return false;
  const encryption = (config.MAIL_ENCRYPTION ?? "ssl").toLowerCase();
  const timeout = Math.max(1, Number(config.MAIL_TIMEOUT) || 5) * 1000;

  try {
    const transport = createTransport({
      host: config.MAIL_HOST,
      port: Number(config.MAIL_PORT) || 465,
      secure: encryption === "ssl",
      requireTLS: encryption === "tls",
      auth: config.MAIL_USERNAME ? { user: config.MAIL_USERNAME, pass: config.MAIL_PASSWORD } : undefined,
      connectionTimeout: timeout,
      greetingTimeout: timeout,
      socketTimeout: timeout,
    });
    await transport.sendMail({
      from: { name: config.MAIL_FROM_NAME ?? "Business Growers", address: config.MAIL_FROM_ADDRESS ?? config.MAIL_USERNAME ?? "" },
      to,
      subject,
      text,
      html,
    });
    return true;
  } catch (error) {
    console.error("[bg-mailer]", error instanceof Error ? error.message : error);
    return false;
  }
}
