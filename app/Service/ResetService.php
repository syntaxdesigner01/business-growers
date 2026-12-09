<?php
declare(strict_types=1);

namespace App\Service;

use App\Http\HttpException;
use App\Support\Audit;
use App\Support\Database;
use App\Support\EmailTemplate;
use App\Support\Ids;

/**
 * Credential recovery. Two separate flows:
 *  - Admins: self-service, single-factor — an emailed link to pick a new password.
 *  - Collectors: office-initiated, two-factor — the office clicks "Send code", which emails
 *    the collector a new PIN and a confirm link, while a separate one-time OTP is shown only
 *    to the office (read to the collector by phone). The PIN only goes live once the
 *    collector submits both together — possessing the email alone isn't enough.
 */
final class ResetService
{
    private const EXPIRY_MINUTES = 10;
    private const MAX_ATTEMPTS = 5;

    public function forgotAdminPassword(string $email): void
    {
        $staff = Database::first(
            "SELECT * FROM staff WHERE email = :email AND role IN ('admin','super_admin') AND deleted_at IS NULL",
            ['email' => strtolower(trim($email))]
        );
        // Never reveal whether the email matched an account.
        if ($staff === null) {
            return;
        }
        $token = bin2hex(random_bytes(32));
        Database::insert('staff_resets', [
            'staff_id'   => $staff['id'],
            'kind'       => 'admin_password',
            'token_hash' => hash('sha256', $token),
            'expires_at' => date('Y-m-d H:i:s', time() + self::EXPIRY_MINUTES * 60),
        ]);
        $resetUrl = EmailTemplate::url('/staff/login') . '?reset=' . $token;
        $mail = EmailTemplate::adminResetLink($staff['full_name'], $resetUrl);
        (new MessageService())->queue('in_app', 'staff:' . $staff['id'], $mail['text'], (int) $staff['id'], $mail['subject'], $mail['html']);
    }

    public function resetAdminPassword(string $token, string $password): void
    {
        if (strlen($password) < 8) {
            throw HttpException::badRequest('A password needs at least 8 characters.');
        }
        $reset = $this->findValid($token, 'admin_password');
        Database::transaction(function () use ($reset, $password) {
            Database::update('staff', ['password_hash' => password_hash($password, PASSWORD_DEFAULT)], 'id = :id', ['id' => $reset['staff_id']]);
            Database::update('staff_resets', ['confirmed_at' => date('Y-m-d H:i:s')], 'id = :id', ['id' => $reset['id']]);
            Audit::log((int) $reset['staff_id'], 'staff.reset_password', 'staff:' . $reset['staff_id']);
        });
    }

    /** @return array{otp:string,expires_in_seconds:int} the one-time code — show it to the admin once, never store it in plain text */
    public function sendCollectorCode(int $staffId, int $actorId): array
    {
        $staff = Database::first("SELECT * FROM staff WHERE id = :id AND role = 'collector' AND deleted_at IS NULL", ['id' => $staffId]);
        if ($staff === null) {
            throw HttpException::notFound('That collector does not exist.');
        }
        $pin = Ids::pin();
        $otp = (string) random_int(100000, 999999);
        $token = bin2hex(random_bytes(32));
        // A fresh code replaces any earlier one still outstanding — only the newest is ever valid.
        Database::execute(
            "DELETE FROM staff_resets WHERE staff_id = :id AND kind = 'collector_pin' AND confirmed_at IS NULL",
            ['id' => $staffId]
        );
        Database::insert('staff_resets', [
            'staff_id'   => $staffId,
            'kind'       => 'collector_pin',
            'token_hash' => hash('sha256', $token),
            'otp_hash'   => password_hash($otp, PASSWORD_DEFAULT),
            'pin_hash'   => password_hash($pin, PASSWORD_DEFAULT),
            'expires_at' => date('Y-m-d H:i:s', time() + self::EXPIRY_MINUTES * 60),
            'created_by' => $actorId,
        ]);
        $confirmUrl = EmailTemplate::url('/collector/login') . '?reset=' . $token;
        $mail = EmailTemplate::collectorResetLink($staff['full_name'], $pin, $confirmUrl);
        (new MessageService())->queue('in_app', 'staff:' . $staffId, $mail['text'], $actorId, $mail['subject'], $mail['html']);
        Audit::log($actorId, 'staff.send_code', 'staff:' . $staffId);
        return ['otp' => $otp, 'expires_in_seconds' => self::EXPIRY_MINUTES * 60];
    }

    /**
     * Resends the email for an already-outstanding code — the collector may have missed it.
     * Issues a fresh PIN and confirm link (the old one stops working the instant this goes
     * out, same as a brand new "Send code" would), but the OTP and the countdown are left
     * exactly as they were: the admin reads the collector the same one-time code as before.
     */
    public function resendCollectorCode(int $staffId, int $actorId): void
    {
        $reset = Database::first(
            "SELECT * FROM staff_resets WHERE staff_id = :id AND kind = 'collector_pin' AND confirmed_at IS NULL ORDER BY id DESC LIMIT 1",
            ['id' => $staffId]
        );
        if ($reset === null || strtotime((string) $reset['expires_at']) < time()) {
            throw HttpException::conflict('There is no active code to resend. Click "Send code" to start a new one.');
        }
        $staff = Database::first('SELECT * FROM staff WHERE id = :id', ['id' => $staffId]);
        $pin = Ids::pin();
        $token = bin2hex(random_bytes(32));
        Database::update('staff_resets', [
            'token_hash' => hash('sha256', $token),
            'pin_hash'   => password_hash($pin, PASSWORD_DEFAULT),
        ], 'id = :id', ['id' => $reset['id']]);
        $confirmUrl = EmailTemplate::url('/collector/login') . '?reset=' . $token;
        $mail = EmailTemplate::collectorResetLink($staff['full_name'], $pin, $confirmUrl);
        (new MessageService())->queue('in_app', 'staff:' . $staffId, $mail['text'], $actorId, $mail['subject'], $mail['html']);
        Audit::log($actorId, 'staff.resend_code', 'staff:' . $staffId);
    }

    public function confirmCollectorReset(string $token, string $otp, string $pin): void
    {
        $reset = $this->findValid($token, 'collector_pin');
        if ($reset['attempts'] >= self::MAX_ATTEMPTS) {
            throw HttpException::conflict('Too many attempts. Ask the office to send a new code.');
        }
        $otpOk = password_verify($otp, (string) $reset['otp_hash']);
        $pinOk = password_verify($pin, (string) $reset['pin_hash']);
        if (!$otpOk || !$pinOk) {
            Database::execute('UPDATE staff_resets SET attempts = attempts + 1 WHERE id = :id', ['id' => $reset['id']]);
            throw HttpException::badRequest('That code and PIN do not match. Check them and try again.');
        }
        Database::transaction(function () use ($reset, $pin) {
            Database::update('staff', ['pin_hash' => password_hash($pin, PASSWORD_DEFAULT)], 'id = :id', ['id' => $reset['staff_id']]);
            Database::update('staff_resets', ['confirmed_at' => date('Y-m-d H:i:s')], 'id = :id', ['id' => $reset['id']]);
            Audit::log((int) $reset['staff_id'], 'staff.confirm_reset', 'staff:' . $reset['staff_id']);
        });

        // A final record of what the PIN now is — same plaintext moment as above, never stored.
        $staff = Database::first('SELECT * FROM staff WHERE id = :id', ['id' => $reset['staff_id']]);
        $mail = EmailTemplate::pinConfirmed($staff['full_name'], $pin);
        (new MessageService())->queue('in_app', 'staff:' . $reset['staff_id'], $mail['text'], (int) $reset['staff_id'], $mail['subject'], $mail['html']);
    }

    private function findValid(string $token, string $kind): array
    {
        $reset = Database::first(
            'SELECT * FROM staff_resets WHERE token_hash = :h AND kind = :k',
            ['h' => hash('sha256', $token), 'k' => $kind]
        );
        if ($reset === null) {
            throw HttpException::notFound('That link is invalid.');
        }
        if ($reset['confirmed_at'] !== null) {
            throw HttpException::conflict('That link has already been used.');
        }
        if (strtotime((string) $reset['expires_at']) < time()) {
            throw HttpException::conflict('That link has expired. Ask for a new one.');
        }
        return $reset;
    }
}
