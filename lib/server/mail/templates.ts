import "server-only";
import { env } from "../env";

// Email clients ignore stylesheets, so these are the one place styles are inline.
export interface Mail {
  subject: string;
  text: string;
  html: string;
}

/** Links come from APP_URL only, never from the request, so they cannot be pointed elsewhere. */
export function appUrl(path: string): string {
  return (env().APP_URL ?? "http://localhost:3000").replace(/\/+$/, "") + path;
}

const esc = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);

const paragraph = (text: string) =>
  `<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334155;">${esc(text)}</p>`;

/** A small label and value strip under the introduction. */
function factsTable(facts: [string, string][]): string {
  if (facts.length === 0) return "";
  const rows = facts
    .map(
      ([label, value]) =>
        `<tr><td style="padding:4px 0;font-size:13px;color:#64748B;">${esc(label)}</td>` +
        `<td style="padding:4px 0;font-size:13px;color:#0B1F3A;font-weight:600;text-align:right;">${esc(value)}</td></tr>`,
    )
    .join("");
  return (
    `<table role="presentation" width="100%" style="margin:0 0 16px;border-top:1px solid #EEF1F4;border-bottom:1px solid #EEF1F4;padding:8px 0;">` +
    `<tr><td colspan="2" style="padding:8px 0 0;"></td></tr>${rows}<tr><td colspan="2" style="padding:0 0 8px;"></td></tr></table>`
  );
}

function shell(heading: string, intro: string, body: string, url: string, label: string): string {
  return `<!doctype html>
<html>
<body style="margin:0;padding:0;background:#F4FBF5;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4FBF5;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;">
<tr><td align="center">
<table role="presentation" width="100%" style="max-width:480px;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E5E9EF;">
<tr><td style="background:#0E5E3F;padding:24px 28px;">
<div style="color:#FFFFFF;font-size:12px;letter-spacing:.06em;text-transform:uppercase;opacity:.85;">Business Growers</div>
<div style="color:#FFFFFF;font-size:19px;font-weight:700;margin-top:4px;">Thrift &amp; Credit Co-op</div>
</td></tr>
<tr><td style="padding:28px;">
<h1 style="margin:0 0 10px;font-size:20px;color:#0B1F3A;">${esc(heading)}</h1>
${paragraph(intro)}
${body}
<a href="${esc(url)}" style="display:inline-block;background:#1C8236;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:14px;padding:12px 22px;border-radius:999px;box-shadow:0 10px 22px rgba(28,130,54,.25);">${esc(label)}</a>
</td></tr>
<tr><td style="padding:18px 28px;background:#F4FBF5;border-top:1px solid #E5E9EF;">
<p style="margin:0;font-size:12px;color:#64748B;font-style:italic;">Small small, e go gather.</p>
<p style="margin:6px 0 0;font-size:11px;color:#94A3B8;">If you weren't expecting this email, please contact the office.</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

/** Self-service: anyone asked to reset their own password, any role, any door. */
export function passwordResetLink(name: string, resetUrl: string): Mail {
  return {
    subject: "Reset your Business Growers password",
    text:
      `We got a request to reset your Business Growers password, ${name}.\n\n` +
      `Set a new one here: ${resetUrl}\n\nThis link expires in 10 minutes. If you didn't ask for this, you can ignore it.\n\nSmall small, e go gather.`,
    html: shell(
      "Reset your password",
      `Hi ${name}, we got a request to reset your password.`,
      paragraph("This link expires in 10 minutes. If you didn't ask for this, you can ignore this email."),
      resetUrl,
      "Reset your password",
    ),
  };
}

/** A fresh account's first password is chosen by the person themselves, not typed for them. */
export function passwordSetupLink(name: string, setUrl: string): Mail {
  return {
    subject: "Set your Business Growers password",
    text:
      `Welcome to Business Growers, ${name}. Your account is ready — choose your own password to finish setting it up.\n\n` +
      `Set it here: ${setUrl}\n\nThis link expires in 24 hours.\n\nSmall small, e go gather.`,
    html: shell(
      "Set your password",
      `Hi ${name}, your account is ready. Choose your own password to finish setting it up.`,
      paragraph("This link expires in 24 hours."),
      setUrl,
      "Set your password",
    ),
  };
}

/** The confirmation that a password change went through. */
export function passwordChanged(name: string, loginUrl: string): Mail {
  return {
    subject: "Your Business Growers password was changed",
    text:
      `Your password was just changed, ${name}.\n\nSign in at ${loginUrl}.\n\n` +
      `If you didn't make this change, contact the office immediately.\n\nSmall small, e go gather.`,
    html: shell(
      "Password changed",
      `Hi ${name}, your password was just changed.`,
      paragraph("If you didn't make this change, contact the office immediately."),
      loginUrl,
      "Sign in",
    ),
  };
}

const naira = (amount: number) => `₦${amount.toLocaleString("en-US")}`;

/** An office account is live. The password was set at onboarding and is not repeated. */
export function staffWelcomeAdmin(name: string, email: string): Mail {
  const loginUrl = appUrl("/staff/login");
  return {
    subject: "Welcome to Business Growers",
    text:
      `Welcome to Business Growers, ${name}.\n\nYour account is ready. Sign in at ${loginUrl} with your email (${email}) and the password set for you.\n\n` +
      `Small small, e go gather.`,
    html: shell(
      "Welcome to the team",
      `Hi ${name}, your account is ready. Sign in with the email and password set for you at onboarding.`,
      factsTable([["Email", email]]),
      loginUrl,
      "Open the admin console",
    ),
  };
}

/** The welcome note for a saver. It lists what they have opened — there is no daily amount to quote. */
export function customerApproved(name: string, cards: { cardNo: string; dailyAmount: number }[]): Mail {
  const line = cards.length === 0
    ? "Your collector can open your card and start marking it straight away."
    : `Your card ${cards.map((card) => `${card.cardNo} at ${naira(card.dailyAmount)} a day`).join(", ")} is ready.`;
  return {
    subject: "You're signed up — Business Growers",
    text:
      `Good news, ${name}! You are now signed up with Business Growers.\n\n${line}\n\n` +
      `Pay your collector each day. On day 31 you collect 30 days of your money back.\n\nSmall small, e go gather.`,
    html: shell(
      "You’re all set",
      `Good news, ${name}! You are signed up, and your collector can start marking your card.`,
      factsTable([
        ...cards.map((card): [string, string] => [card.cardNo, `${naira(card.dailyAmount)} a day · 31 days`]),
        ["You collect", "30 days back on day 31"],
      ]),
      appUrl("/"),
      "Visit our website",
    ),
  };
}

/** Boxes were filled on a saver's card. */
export function savingPosted(name: string, amount: number, cardNo: string, days: number, boxesLeft: number): Mail {
  const filled = days === 1 ? "1 day" : `${days} days`;
  const left = boxesLeft === 0 ? "Your card is full." : `${boxesLeft} ${boxesLeft === 1 ? "day" : "days"} left on it.`;
  return {
    subject: `${naira(amount)} received — Business Growers`,
    text:
      `Hi ${name}, we marked ${filled} on card ${cardNo} — ${naira(amount)}.\n\n${left}\n\n` +
      `Small small, e go gather.`,
    html: shell(
      "Savings received",
      `Hi ${name}, we marked ${filled} on your card.`,
      factsTable([["Card", cardNo], ["Days marked", filled], ["Amount", naira(amount)], ["Days left", String(boxesLeft)]]),
      appUrl("/"),
      "Visit our website",
    ),
  };
}
