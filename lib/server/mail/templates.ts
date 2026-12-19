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

const pinBlock = (label: string, code: string) =>
  `<div style="background:#F4FBF5;border:1.5px solid #CFE8D6;border-radius:12px;padding:18px;text-align:center;margin:0 0 16px;">` +
  `<div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#64748B;margin-bottom:8px;">${esc(label)}</div>` +
  `<div style="font-size:30px;font-weight:700;letter-spacing:.3em;color:#0E5E3F;font-family:'Courier New',Courier,monospace;">${esc(code)}</div></div>`;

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

/** An admin asked to reset their password. */
export function adminResetLink(name: string, resetUrl: string): Mail {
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

/** The office started a collector PIN reset. The PIN is not live until the collector confirms it. */
export function collectorResetLink(name: string, pin: string, confirmUrl: string): Mail {
  return {
    subject: "Confirm your Business Growers PIN reset",
    text:
      `The office started a PIN reset for your account, ${name}.\n\nYour new PIN is: ${pin}\n\n` +
      `This isn't active yet — call the office for your one-time confirmation code, then finish the reset here: ${confirmUrl}\n\n` +
      `This link expires in 10 minutes.\n\nSmall small, e go gather.`,
    html: shell(
      "Confirm your PIN reset",
      `Hi ${name}, the office started a PIN reset for your account.`,
      pinBlock("Your new PIN", pin) +
        paragraph("This PIN isn't active yet. Call the office for your one-time confirmation code, then use the button below to enter both and finish the reset. The link expires in 10 minutes."),
      confirmUrl,
      "Confirm and activate",
    ),
  };
}

/** The confirmation succeeded and the PIN is live. */
export function pinConfirmed(name: string, pin: string): Mail {
  const loginUrl = appUrl("/collector/login");
  return {
    subject: "Your Business Growers PIN has been set",
    text:
      `Your Business Growers PIN has been successfully set, ${name}.\n\nYour PIN is: ${pin}\n\n` +
      `Check it against the PIN you entered just now — that's the one you should always sign in with. ` +
      `Keep it somewhere confidential and never share it with anyone, including office staff.\n\n` +
      `Sign in at ${loginUrl}.\n\nIf you didn't make this change, contact the office immediately.\n\nSmall small, e go gather.`,
    html: shell(
      "PIN successfully set",
      `Hi ${name}, your sign-in PIN has been successfully set.`,
      pinBlock("Your PIN", pin) +
        paragraph("Check this against the PIN you just entered to confirm it’s right, then use that one every time you sign in. Keep it somewhere confidential — never share it with anyone, including office staff. If you didn’t make this change, contact the office immediately."),
      loginUrl,
      "Open the collector app",
    ),
  };
}

const naira = (amount: number) => `₦${amount.toLocaleString("en-US")}`;

/** A collector's account is live, with the PIN they sign in with. */
export function staffWelcomeCollector(name: string, email: string, pin: string): Mail {
  const loginUrl = appUrl("/collector/login");
  return {
    subject: "Welcome to Business Growers",
    text:
      `Welcome to Business Growers, ${name}.\n\nYour collector account is ready. Sign in at ${loginUrl} with:\n` +
      `Email: ${email}\nPIN: ${pin}\n\n` +
      `Keep this PIN private — if you ever forget it, ask the office to reset it. Nobody else can set it for you.\n\n` +
      `Small small, e go gather.`,
    html: shell(
      "Welcome to the team",
      `Hi ${name}, your collector account is ready. Sign in on your phone or the collector desk with the details below.`,
      factsTable([["Email", email]]) +
        pinBlock("Your sign-in PIN", pin) +
        paragraph("Keep this PIN private. If you ever forget it, ask the office to reset it — nobody else can set a new one for you."),
      loginUrl,
      "Open the collector app",
    ),
  };
}

/** An admin's account is live. The password was set at onboarding and is not repeated. */
export function staffWelcomeAdmin(name: string, email: string): Mail {
  const loginUrl = appUrl("/staff/login");
  return {
    subject: "Welcome to Business Growers",
    text:
      `Welcome to Business Growers, ${name}.\n\nYour admin account is ready. Sign in at ${loginUrl} with your email (${email}) and the password set for you.\n\n` +
      `Small small, e go gather.`,
    html: shell(
      "Welcome to the team",
      `Hi ${name}, your admin account is ready. Sign in with the email and password set for you at onboarding.`,
      factsTable([["Email", email]]),
      loginUrl,
      "Open the admin console",
    ),
  };
}

/** The office reset a collector's PIN. */
export function pinReset(name: string, pin: string): Mail {
  const loginUrl = appUrl("/collector/login");
  return {
    subject: "Your Business Growers PIN was reset",
    text: `Your sign-in PIN was reset, ${name}.\n\nYour new PIN is: ${pin}\n\nSign in at ${loginUrl}.\n\nSmall small, e go gather.`,
    html: shell(
      "Your PIN was reset",
      `Hi ${name}, your sign-in PIN was just reset by the office.`,
      pinBlock("Your new PIN", pin),
      loginUrl,
      "Open the collector app",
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
