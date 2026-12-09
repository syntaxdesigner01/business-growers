<?php
declare(strict_types=1);

namespace App\Service;

use App\Http\HttpException;
use App\Support\Audit;
use App\Support\Database;
use App\Support\Ids;

/** "Hand in cash": a collector closes their round, the office confirms what arrived. */
final class RemittanceService
{
    /** Called from the collector app. `expected` is taken from the round, never from the device. */
    public function handIn(array $collector, int $handedIn, string $method = 'cash', ?string $date = null, ?string $note = null): array
    {
        $roundDate = $date ?? date('Y-m-d');
        $collectorId = (int) $collector['id'];

        return Database::transaction(function () use ($collector, $collectorId, $handedIn, $method, $roundDate, $note) {
            if (Database::value(
                'SELECT 1 FROM remittances WHERE collector_id = :c AND round_date = :d',
                ['c' => $collectorId, 'd' => $roundDate]
            )) {
                throw HttpException::conflict('You already handed in cash for this round.');
            }
            if ($collector['market_id'] === null) {
                throw HttpException::badRequest('You are not assigned to a market yet. Talk to the office.');
            }

            $expected = (int) Database::value(
                "SELECT COALESCE(SUM(amount), 0) FROM postings
                 WHERE collector_id = :c AND DATE(posted_at) = :d AND status <> 'reversed'",
                ['c' => $collectorId, 'd' => $roundDate]
            );

            $reference = Ids::reference('REM', $roundDate);
            $id = Database::insert('remittances', [
                'reference'    => $reference,
                'collector_id' => $collectorId,
                'market_id'    => (int) $collector['market_id'],
                'round_date'   => $roundDate,
                'expected'     => $expected,
                'handed_in'    => $handedIn,
                'method'       => $method,
                'status'       => 'pending',
                'note'         => $note,
            ]);

            Audit::log($collectorId, 'remittance.hand_in', 'remittance:' . $id, [
                'reference' => $reference,
                'expected'  => $expected,
                'handed_in' => $handedIn,
            ]);

            return ['id' => $id, 'reference' => $reference, 'expected' => $expected, 'handed_in' => $handedIn];
        });
    }

    /** The office counted the cash. Short or disputed rounds stay on the record. */
    public function decide(int $id, string $status, int $actorId, ?string $note = null): void
    {
        if (!in_array($status, ['confirmed', 'short', 'disputed'], true)) {
            throw HttpException::badRequest('Unknown remittance status.');
        }
        Database::transaction(function () use ($id, $status, $actorId, $note) {
            $remittance = Database::first('SELECT * FROM remittances WHERE id = :id FOR UPDATE', ['id' => $id]);
            if ($remittance === null) {
                throw HttpException::notFound('That remittance does not exist.');
            }
            if ($remittance['status'] !== 'pending') {
                throw HttpException::conflict('That remittance was already settled.');
            }
            Database::update('remittances', [
                'status'       => $status,
                'confirmed_by' => $actorId,
                'confirmed_at' => date('Y-m-d H:i:s'),
                'note'         => $note ?? $remittance['note'],
            ], 'id = :id', ['id' => $id]);
            Audit::log($actorId, 'remittance.' . $status, 'remittance:' . $id, [
                'reference'  => $remittance['reference'],
                'difference' => (int) $remittance['handed_in'] - (int) $remittance['expected'],
            ]);
        });
    }
}
