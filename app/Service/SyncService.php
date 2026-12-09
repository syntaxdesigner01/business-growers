<?php
declare(strict_types=1);

namespace App\Service;

use App\Http\HttpException;
use App\Support\Database;
use Throwable;

/**
 * Offline sync for the collector app. The device generates each posting's reference, so
 * sending the same batch twice is safe: a reference already on the server is reported as
 * a duplicate rather than posted again.
 *
 * A queued posting names the account it belongs to. Older builds queued a customer and a
 * day count instead; those rows cannot be posted and are reported as failed, which is why
 * the device's queue store is versioned.
 */
final class SyncService
{
    public function __construct(private SavingsService $savings = new SavingsService())
    {
    }

    /**
     * @param list<array<string,mixed>> $queued postings as the device stored them
     * @return array{accepted:list<array{reference:string,id:int}>,duplicates:list<string>,
     *               failed:list<array{reference:string|null,error:string}>}
     */
    public function postings(array $queued, array $collector): array
    {
        $accepted = [];
        $duplicates = [];
        $failed = [];

        foreach ($queued as $item) {
            $reference = isset($item['reference']) && is_string($item['reference']) ? $item['reference'] : null;
            try {
                $result = $this->savings->post([
                    'account_id'   => (int) ($item['account_id'] ?? 0),
                    'collector_id' => (int) $collector['id'],
                    'amount'       => (int) ($item['amount'] ?? 0),
                    'method'       => in_array($item['method'] ?? null, ['cash', 'transfer'], true) ? (string) $item['method'] : 'cash',
                    'channel'      => 'collector',
                    'posted_at'    => $this->cleanDate($item['posted_at'] ?? null),
                    'note'         => isset($item['note']) ? (string) $item['note'] : null,
                    'reference'    => $reference,
                ], (int) $collector['id']);

                if ($result['duplicate']) {
                    $duplicates[] = $result['reference'];
                } else {
                    $accepted[] = ['reference' => $result['reference'], 'id' => $result['id']];
                }
            } catch (HttpException $e) {
                // One bad row must not block the rest of the queue. An HttpException
                // already carries a message meant for a person.
                $failed[] = ['reference' => $reference, 'error' => $e->getMessage()];
            } catch (Throwable $e) {
                // Anything else is ours, not the collector's: log it and tell the
                // device something it can show, rather than raw exception text.
                error_log('[zion-sync] ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
                $failed[] = ['reference' => $reference, 'error' => 'This one could not be saved. The office will check it.'];
            }
        }

        return ['accepted' => $accepted, 'duplicates' => $duplicates, 'failed' => $failed];
    }

    /** What the device needs to work offline for the rest of the day. */
    public function snapshot(array $collector, string $date): array
    {
        $customers = (new \App\Repository\CustomerRepository())->roundFor((int) $collector['id'], $date);
        // There is no agreed daily amount to add up any more, so the round's target is
        // the collector's own, off their staff record. Nobody is ever "behind": a saver
        // pays when they like.
        $target = (int) $collector['daily_target'];
        $collected = (int) Database::value(
            "SELECT COALESCE(SUM(amount), 0) FROM postings
             WHERE collector_id = :c AND DATE(posted_at) = :d AND status <> 'reversed'",
            ['c' => (int) $collector['id'], 'd' => $date]
        );

        return [
            'date'      => $date,
            'collector' => [
                'id'     => (int) $collector['id'],
                'name'   => $collector['full_name'],
                'code'   => $collector['staff_code'],
                'phone'  => $collector['phone'],
                'target' => (int) $collector['daily_target'],
                'market' => $collector['market_name'] ?? null,
            ],
            'round'     => [
                'target'      => $target,
                'collected'   => $collected,
                'savers'      => count($customers),
                'savers_paid' => count(array_filter($customers, static fn ($c) => $c['paid'])),
            ],
            'savers'    => $customers,
        ];
    }

    private function cleanDate(mixed $value): string
    {
        if (!is_string($value) || $value === '') {
            return date('Y-m-d H:i:s');
        }
        $time = strtotime($value);
        // A device clock ahead of the server would post into the future; clamp it to now.
        return date('Y-m-d H:i:s', $time === false || $time > time() ? time() : $time);
    }
}
