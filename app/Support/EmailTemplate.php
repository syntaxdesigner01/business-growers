<?php
declare(strict_types=1);

namespace App\Support;

/**
 * Branded HTML email shells — green & white, matching the rest of the app
 * (design_architecture.md's palette). Email clients don't load web fonts or external
 * stylesheets reliably, so everything here is inline, table-based and uses system fonts.
 * Each builder returns ['subject'=>, 'text'=>, 'html'=>] — the plain-text version is what
 * gets stored in `messages.body` (and shown in the Communication screen); the HTML is only
 * used for the actual send.
 */
final class EmailTemplate
{
    /** A collector's welcome email — their account, plus the PIN they sign in with. */
    public static function staffWelcomeCollector(string $name, string $email, string $pin): array
    {
        $loginUrl = self::url('/collector/login');
        $text = "Welcome to Business Growers, {$name}.\n\n"
            . "Your collector account is ready. Sign in at {$loginUrl} with:\n"
            . "Email: {$email}\nPIN: {$pin}\n\n"
            . "Keep this PIN private — if you ever forget it, ask the office to reset it. Nobody else can set it for you.\n\n"
            . "Small small, e go gather.";
        $html = self::shell(
            'Welcome to the team',
            "Hi {$name}, your collector account is ready. Sign in on your phone or the collector desk with the details below.",
            [
                ['Email', self::esc($email)],
            ],
            self::pinBlock('Your sign-in PIN', $pin)
            . self::paragraph('Keep this PIN private. If you ever forget it, ask the office to reset it — nobody else can set a new one for you.'),
            $loginUrl,
            'Open the collector app'
        );
        return ['subject' => "Welcome to Business Growers", 'text' => $text, 'html' => $html];
    }

    /** An admin's welcome email — their account is live, password already set at onboarding. */
    public static function staffWelcomeAdmin(string $name, string $email): array
    {
        $loginUrl = self::url('/staff/login');
        $text = "Welcome to Business Growers, {$name}.\n\n"
            . "Your admin account is ready. Sign in at {$loginUrl} with your email ({$email}) and the password set for you.\n\n"
            . "Small small, e go gather.";
        $html = self::shell(
            'Welcome to the team',
            "Hi {$name}, your admin account is ready. Sign in with the email and password set for you at onboarding.",
            [
                ['Email', self::esc($email)],
            ],
            '',
            $loginUrl,
            'Open the admin console'
        );
        return ['subject' => "Welcome to Business Growers", 'text' => $text, 'html' => $html];
    }

    /** A collector's PIN was reset — system-generated, nobody types it in by hand. */
    public static function pinReset(string $name, string $pin): array
    {
        $loginUrl = self::url('/collector/login');
        $text = "Your sign-in PIN was reset, {$name}.\n\nYour new PIN is: {$pin}\n\nSign in at {$loginUrl}.\n\nSmall small, e go gather.";
        $html = self::shell(
            'Your PIN was reset',
            "Hi {$name}, your sign-in PIN was just reset by the office.",
            [],
            self::pinBlock('Your new PIN', $pin),
            $loginUrl,
            'Open the collector app'
        );
        return ['subject' => "Your Business Growers PIN was reset", 'text' => $text, 'html' => $html];
    }

    /**
     * The office triggered a collector PIN reset. This PIN isn't live yet — the collector
     * also needs the one-time code the office reads to them by phone before it's confirmed.
     */
    public static function collectorResetLink(string $name, string $pin, string $confirmUrl): array
    {
        $text = "The office started a PIN reset for your account, {$name}.\n\n"
            . "Your new PIN is: {$pin}\n\n"
            . "This isn't active yet — call the office for your one-time confirmation code, "
            . "then finish the reset here: {$confirmUrl}\n\nThis link expires in 10 minutes.\n\nSmall small, e go gather.";
        $html = self::shell(
            'Confirm your PIN reset',
            "Hi {$name}, the office started a PIN reset for your account.",
            [],
            self::pinBlock('Your new PIN', $pin)
            . self::paragraph('This PIN isn\'t active yet. Call the office for your one-time confirmation code, then use the button below to enter both and finish the reset. The link expires in 10 minutes.'),
            $confirmUrl,
            'Confirm and activate'
        );
        return ['subject' => "Confirm your Business Growers PIN reset", 'text' => $text, 'html' => $html];
    }

    /** The two-factor confirm just succeeded — the PIN is live. Final record of what it is. */
    public static function pinConfirmed(string $name, string $pin): array
    {
        $loginUrl = self::url('/collector/login');
        $text = "Your Business Growers PIN has been successfully set, {$name}.\n\n"
            . "Your PIN is: {$pin}\n\n"
            . "Check it against the PIN you entered just now — that's the one you should always sign in with. "
            . "Keep it somewhere confidential and never share it with anyone, including office staff.\n\n"
            . "Sign in at {$loginUrl}.\n\nIf you didn't make this change, contact the office immediately.\n\nSmall small, e go gather.";
        $html = self::shell(
            'PIN successfully set',
            "Hi {$name}, your sign-in PIN has been successfully set.",
            [],
            self::pinBlock('Your PIN', $pin)
            . self::paragraph('Check this against the PIN you just entered to confirm it’s right, then use that one every time you sign in. Keep it somewhere confidential — never share it with anyone, including office staff. If you didn’t make this change, contact the office immediately.'),
            $loginUrl,
            'Open the collector app'
        );
        return ['subject' => "Your Business Growers PIN has been set", 'text' => $text, 'html' => $html];
    }

    /** An admin asked to reset their password. */
    public static function adminResetLink(string $name, string $resetUrl): array
    {
        $text = "We got a request to reset your Business Growers password, {$name}.\n\n"
            . "Set a new one here: {$resetUrl}\n\nThis link expires in 10 minutes. If you didn't ask for this, you can ignore it.\n\nSmall small, e go gather.";
        $html = self::shell(
            'Reset your password',
            "Hi {$name}, we got a request to reset your password.",
            [],
            self::paragraph('This link expires in 10 minutes. If you didn\'t ask for this, you can ignore this email.'),
            $resetUrl,
            'Reset your password'
        );
        return ['subject' => "Reset your Business Growers password", 'text' => $text, 'html' => $html];
    }

    /** A saver's request was approved — only sent if the office has an email on file for them. */
    /**
     * The welcome note. There is no daily amount to quote any more — savers put in what
     * they like, when they like — so this lists the accounts they have opened instead.
     *
     * @param list<string> $accounts product names, e.g. ['Fixed savings · 1 year · 4%']
     */
    public static function customerApproved(string $name, array $accounts = []): array
    {
        $line = $accounts === []
            ? "Your collector can start recording your savings straight away."
            : "You have opened: " . implode(', ', $accounts) . ".";

        $text = "Good news, {$name}! You are now signed up with Business Growers.\n\n"
            . "{$line}\n\n"
            . "Save what you like, when you like. No fees — we only charge for the SMS alert.\n\n"
            . "Small small, e go gather.";

        $facts = [];
        foreach ($accounts as $account) {
            $facts[] = ['Account', self::esc($account)];
        }
        $facts[] = ['Charges', 'None, apart from the SMS alert'];

        $html = self::shell(
            'You’re all set',
            "Good news, {$name}! You are signed up, and your collector can start recording your savings.",
            $facts,
            '',
            self::url('/'),
            'Visit our website'
        );
        return ['subject' => "You're signed up — Business Growers", 'text' => $text, 'html' => $html];
    }

    /**
     * A posting was approved against a saver's account. Only queued when the payer has
     * an email on file (SavingsService::approve), same best-effort rule as everything
     * else here — no fee is ever deducted, so the amount banked is the amount received.
     */
    public static function savingPosted(string $name, int $amount, string $product, int $balance): array
    {
        $amountN  = '₦' . number_format($amount);
        $balanceN = '₦' . number_format($balance);

        $text = "Hi {$name}, we received {$amountN} into your {$product}.\n\n"
            . "Your balance is now {$balanceN}.\n\n"
            . "No fees — we only charge for the SMS alert.\n\nSmall small, e go gather.";

        $html = self::shell(
            'Savings received',
            "Hi {$name}, we received your savings — nothing deducted, as always.",
            [
                ['Account', self::esc($product)],
                ['Amount received', $amountN],
                ['Balance now', $balanceN],
            ],
            '',
            self::url('/'),
            'Visit our website'
        );
        return ['subject' => "{$amountN} received — Business Growers", 'text' => $text, 'html' => $html];
    }

    public static function url(string $path): string
    {
        $base = rtrim((string) (getenv('APP_URL') ?: ''), '/');
        return $base !== '' ? $base . $path : $path;
    }

    private static function esc(string $value): string
    {
        return htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
    }

    private static function paragraph(string $text): string
    {
        return '<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334155;">' . self::esc($text) . '</p>';
    }

    /** A boxed, letter-spaced code — used for the PIN, large enough to read at a glance. */
    private static function pinBlock(string $label, string $code): string
    {
        return '<div style="background:#F4FBF5;border:1.5px solid #CFE8D6;border-radius:12px;padding:18px;text-align:center;margin:0 0 16px;">'
            . '<div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#64748B;margin-bottom:8px;">' . self::esc($label) . '</div>'
            . '<div style="font-size:30px;font-weight:700;letter-spacing:.3em;color:#0E5E3F;font-family:\'Courier New\',Courier,monospace;">' . self::esc($code) . '</div>'
            . '</div>';
    }

    /**
     * @param list<array{0:string,1:string}> $facts a small key/value strip under the intro
     */
    private static function shell(string $heading, string $intro, array $facts, string $bodyHtml, string $ctaUrl, string $ctaLabel): string
    {
        $factsHtml = '';
        foreach ($facts as [$label, $value]) {
            $factsHtml .= '<tr>'
                . '<td style="padding:4px 0;font-size:13px;color:#64748B;">' . self::esc($label) . '</td>'
                . '<td style="padding:4px 0;font-size:13px;color:#0B1F3A;font-weight:600;text-align:right;">' . $value . '</td>'
                . '</tr>';
        }
        $factsBlock = $factsHtml === '' ? '' : '<table role="presentation" width="100%" style="margin:0 0 16px;border-top:1px solid #EEF1F4;border-bottom:1px solid #EEF1F4;padding:8px 0;">'
            . '<tr><td colspan="2" style="padding:8px 0 0;"></td></tr>' . $factsHtml . '<tr><td colspan="2" style="padding:0 0 8px;"></td></tr></table>';
        $introHtml = self::paragraph($intro);

        return <<<HTML
<!doctype html>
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
<h1 style="margin:0 0 10px;font-size:20px;color:#0B1F3A;">{$heading}</h1>
{$introHtml}
{$factsBlock}
{$bodyHtml}
<a href="{$ctaUrl}" style="display:inline-block;background:#1C8236;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:14px;padding:12px 22px;border-radius:999px;box-shadow:0 10px 22px rgba(28,130,54,.25);">{$ctaLabel}</a>
</td></tr>
<tr><td style="padding:18px 28px;background:#F4FBF5;border-top:1px solid #E5E9EF;">
<p style="margin:0;font-size:12px;color:#64748B;font-style:italic;">Small small, e go gather.</p>
<p style="margin:6px 0 0;font-size:11px;color:#94A3B8;">If you weren't expecting this email, please contact the office.</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
HTML;
    }
}
