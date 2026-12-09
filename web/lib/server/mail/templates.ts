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
