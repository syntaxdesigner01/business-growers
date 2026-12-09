<?php
declare(strict_types=1);

namespace App\Service;

use App\Http\HttpException;
use App\Support\Audit;
use App\Support\Database;
use App\Support\Mailer;

/**
 * SMS and email. Messages are queued here. SMS still has no provider, so SMS/WhatsApp stay
 * queued-only. Email (the 'in_app' channel) is actually sent through Mailer when the
 * recipient has a real address on file — staff always do ('staff:<id>'); a saver
 * ('customer:<id>') only does if the office has added one via their KYC, since most savers
 * don't have email at all. The broader market/all_savers audiences stay queued-only — no
 * single email to resolve them to.
 */
final class MessageService
{
    /** An SMS is charged per 160 characters. */
    private const SMS_UNIT = 160;

    /**
     * @param string $audience 'customer:142', 'market:3', 'all_savers' or 'staff:7'
     */
    public function queue(string $channel, string $audience, string $body, int $actorId, string $subject = "Business Growers", ?string $html = null): array
    {
        if (!in_array($channel, ['sms', 'whatsapp', 'in_app'], true)) {
            throw HttpException::badRequest('Unknown channel.');
        }
        if (trim($body) === '') {
            throw HttpException::badRequest('Write the message first.');
        }

        $recipients = $this->resolve($audience);
        if ($recipients === 0) {
            throw HttpException::badRequest('That audience has nobody in it.');
        }

        $units = $channel === 'sms'
            ? (int) ceil(mb_strlen($body) / self::SMS_UNIT) * $recipients
            : $recipients;

        $id = Database::insert('messages', [
            'channel'  => $channel,
            'audience' => $audience,
            'body'     => $body,
            'sent_by'  => $actorId,
            'status'   => 'queued',
            'units'    => $units,
        ]);

        Audit::log($actorId, 'message.queue', 'message:' . $id, [
            'channel'    => $channel,
            'audience'   => $audience,
            'recipients' => $recipients,
        ]);

        if ($channel === 'in_app') {
            // Deliberately after the commit: the send talks to an SMTP server over the
            // network, and inside the caller's transaction that held row locks for the
            // whole connect timeout — ten seconds per staff activation when the mail
            // host is unreachable, which looked to the office like a dead button.
            Database::afterCommit(function () use ($id, $audience, $subject, $body, $html) {
                $this->trySend($id, $audience, $subject, $body, $html);
            });
        }

        return ['id' => $id, 'recipients' => $recipients, 'units' => $units];
    }

    /** Sends immediately if the audience has a real email address on file and mail is configured. */
    private function trySend(int $messageId, string $audience, string $subject, string $body, ?string $html): void
    {
        if (!Mailer::isConfigured()) {
            return;
        }
        $email = null;
        if (preg_match('/^staff:(\d+)$/', $audience, $m)) {
            $email = Database::value('SELECT email FROM staff WHERE id = :id', ['id' => (int) $m[1]]);
        } elseif (preg_match('/^customer:(\d+)$/', $audience, $m)) {
            $email = Database::value('SELECT email FROM customers WHERE id = :id', ['id' => (int) $m[1]]);
        }
        if (!$email) {
            return;
        }
        $status = Mailer::send((string) $email, $subject, $body, $html) ? 'sent' : 'failed';
        Database::update('messages', ['status' => $status], 'id = :id', ['id' => $messageId]);
    }

    /** How many savers an audience string covers. */
    public function resolve(string $audience): int
    {
        if ($audience === 'all_savers') {
            return (int) Database::value("SELECT COUNT(*) FROM customers WHERE status = 'active'");
        }
        if (preg_match('/^customer:(\d+)$/', $audience, $m)) {
            return (int) Database::value('SELECT COUNT(*) FROM customers WHERE id = :id', ['id' => (int) $m[1]]);
        }
        if (preg_match('/^market:(\d+)$/', $audience, $m)) {
            return (int) Database::value(
                "SELECT COUNT(*) FROM customers WHERE market_id = :id AND status = 'active'",
                ['id' => (int) $m[1]]
            );
        }
        if (preg_match('/^staff:(\d+)$/', $audience, $m)) {
            return (int) Database::value(
                'SELECT COUNT(*) FROM staff WHERE id = :id AND deleted_at IS NULL',
                ['id' => (int) $m[1]]
            );
        }
        throw HttpException::badRequest('Pick who the message is going to.');
    }
}
