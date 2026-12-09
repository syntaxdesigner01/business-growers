<?php
declare(strict_types=1);

namespace App\Support;

use RuntimeException;

/**
 * A small raw-socket SMTP client — no Composer dependency, matching the rest of this
 * project. Supports implicit TLS (port 465) and STARTTLS (port 587), AUTH LOGIN.
 *
 * Configured from the environment (see .env.example): MAIL_HOST, MAIL_PORT,
 * MAIL_ENCRYPTION (ssl|tls|none), MAIL_USERNAME, MAIL_PASSWORD, MAIL_FROM_ADDRESS,
 * MAIL_FROM_NAME. If MAIL_HOST is blank, mail isn't configured yet — send() returns false
 * instead of throwing, so the rest of the app can keep working with messages queued-only.
 */
final class Mailer
{
    public static function isConfigured(): bool
    {
        return (getenv('MAIL_HOST') ?: '') !== '';
    }

    /** @return bool true if the message was accepted by the SMTP server */
    public static function send(string $toEmail, string $subject, string $textBody, ?string $htmlBody = null): bool
    {
        if (!self::isConfigured()) {
            return false;
        }

        $host       = (string) getenv('MAIL_HOST');
        $port       = (int) (getenv('MAIL_PORT') ?: 465);
        $encryption = strtolower((string) (getenv('MAIL_ENCRYPTION') ?: 'ssl'));
        $username   = (string) getenv('MAIL_USERNAME');
        $password   = (string) getenv('MAIL_PASSWORD');
        $fromEmail  = (string) (getenv('MAIL_FROM_ADDRESS') ?: $username);
        $fromName   = (string) (getenv('MAIL_FROM_NAME') ?: "Business Growers");

        $transport = $encryption === 'ssl' ? 'ssl://' . $host : $host;
        // Every queued email is still sent inline, so a mail host that does not answer
        // costs the operator this long on a button press. Short by default, and
        // MAIL_TIMEOUT raises it where the provider is genuinely slow.
        $timeout = max(1, (int) (getenv('MAIL_TIMEOUT') ?: 5));
        $stream = @stream_socket_client(
            $transport . ':' . $port,
            $errno,
            $errstr,
            $timeout,
            STREAM_CLIENT_CONNECT,
            stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true]])
        );
        if ($stream === false) {
            error_log("[zion-mailer] connect failed: {$errstr} ({$errno})");
            return false;
        }
        // Without this a server that accepts the connection and then stalls would hang
        // the request on the first read, well past the connect timeout above.
        stream_set_timeout($stream, $timeout);

        try {
            self::expect($stream, '220');
            self::command($stream, 'EHLO ' . (parse_url('http://' . $host, PHP_URL_HOST) ?: 'localhost'), '250');

            if ($encryption === 'tls') {
                self::command($stream, 'STARTTLS', '220');
                if (!stream_socket_enable_crypto($stream, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
                    throw new RuntimeException('STARTTLS negotiation failed.');
                }
                self::command($stream, 'EHLO ' . $host, '250');
            }

            self::command($stream, 'AUTH LOGIN', '334');
            self::command($stream, base64_encode($username), '334');
            self::command($stream, base64_encode($password), '235');

            self::command($stream, 'MAIL FROM:<' . $fromEmail . '>', '250');
            self::command($stream, 'RCPT TO:<' . $toEmail . '>', '250');
            self::command($stream, 'DATA', '354');

            $headers = [
                'From: ' . self::encodeHeader($fromName) . ' <' . $fromEmail . '>',
                'To: <' . $toEmail . '>',
                'Subject: ' . self::encodeHeader($subject),
                'MIME-Version: 1.0',
                'Date: ' . date('r'),
            ];

            // SMTP lines are capped (RFC 5321, often enforced hard at ~1000-2048 octets) —
            // the HTML body in particular is built as one long unbroken line of inline
            // styles, so every part is base64-encoded and wrapped at 76 chars/line. That
            // also makes the earlier "escape a lone leading dot" step unnecessary: base64
            // output never produces a line starting with '.'.
            if ($htmlBody === null) {
                $headers[] = 'Content-Type: text/plain; charset=UTF-8';
                $headers[] = 'Content-Transfer-Encoding: base64';
                $message = chunk_split(base64_encode($textBody));
            } else {
                $boundary = 'zd-' . bin2hex(random_bytes(12));
                $headers[] = 'Content-Type: multipart/alternative; boundary="' . $boundary . '"';
                $message = "--{$boundary}\r\n"
                    . "Content-Type: text/plain; charset=UTF-8\r\n"
                    . "Content-Transfer-Encoding: base64\r\n\r\n"
                    . chunk_split(base64_encode($textBody)) . "\r\n"
                    . "--{$boundary}\r\n"
                    . "Content-Type: text/html; charset=UTF-8\r\n"
                    . "Content-Transfer-Encoding: base64\r\n\r\n"
                    . chunk_split(base64_encode($htmlBody)) . "\r\n"
                    . "--{$boundary}--";
            }

            self::command($stream, implode("\r\n", $headers) . "\r\n\r\n" . $message . "\r\n.", '250');

            self::command($stream, 'QUIT', '221');
            return true;
        } catch (RuntimeException $e) {
            error_log('[zion-mailer] ' . $e->getMessage());
            return false;
        } finally {
            fclose($stream);
        }
    }

    private static function encodeHeader(string $value): string
    {
        return preg_match('/[^\x20-\x7E]/', $value) ? '=?UTF-8?B?' . base64_encode($value) . '?=' : $value;
    }

    /** @param resource $stream */
    private static function command($stream, string $line, string $expectCode): void
    {
        fwrite($stream, $line . "\r\n");
        self::expect($stream, $expectCode);
    }

    /** @param resource $stream */
    private static function expect($stream, string $code): void
    {
        $response = '';
        do {
            $line = fgets($stream, 512);
            if ($line === false) {
                throw new RuntimeException('SMTP connection closed unexpectedly.');
            }
            $response = $line;
        } while (isset($line[3]) && $line[3] === '-'); // multi-line response (e.g. "250-...")

        if (!str_starts_with($response, $code)) {
            throw new RuntimeException('Unexpected SMTP response: ' . trim($response));
        }
    }
}
