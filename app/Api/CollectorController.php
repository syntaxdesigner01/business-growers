<?php
declare(strict_types=1);

namespace App\Api;

use App\Http\HttpException;
use App\Http\Request;
use App\Http\Response;
use App\Repository\PostingRepository;
use App\Support\Database;
use App\Repository\RemittanceRepository;
use App\Service\SyncService;

/** The collector app: today's round, history, and the offline sync endpoint. */
final class CollectorController extends Controller
{
    /** Everything the phone needs for the round, so it can then work offline. */
    public function today(Request $request): void
    {
        $collector = $this->collector();
        $date = $request->query('date', date('Y-m-d'));
        $sync = new SyncService();

        $snapshot = $sync->snapshot($collector, $date);
        $snapshot['remittance'] = (new RemittanceRepository())->forRound((int) $collector['id'], $date);
        $snapshot['postings']   = (new PostingRepository())->all([
            'collector_id' => (int) $collector['id'],
            'date'         => $date,
            'limit'        => 100,
        ]);
        // Savers this collector sent in that the office has not verified yet.
        $snapshot['pending'] = (new \App\Repository\CustomerRepository())->all([
            'status'       => 'pending',
            'collector_id' => (int) $collector['id'],
        ]);

        Response::ok($snapshot);
    }

    public function history(Request $request): void
    {
        $collector = $this->collector();
        Response::ok([
            'postings'    => (new PostingRepository())->all(['collector_id' => (int) $collector['id'], 'limit' => 100]),
            'remittances' => (new RemittanceRepository())->all(null, (int) $collector['id']),
        ]);
    }

    /**
     * What the collector has to hand over on the round: approved payouts for their own
     * savers, and food packages those savers have finished paying for.
     */
    public function payouts(Request $request): void
    {
        $collector = $this->collector();
        Response::ok([
            'withdrawals' => array_map(static fn ($r) => [
                'id'        => (int) $r['id'],
                'reference' => $r['reference'],
                'customer'  => $r['customer'],
                'stall'     => $r['stall'],
                // What the saver actually collects: balance plus interest, nothing off.
                'amount'    => (int) $r['amount'] + (int) $r['interest_amount'],
            ], Database::select(
                "SELECT w.id, w.reference, w.amount, w.interest_amount, c.full_name AS customer, c.stall
                 FROM withdrawals w JOIN customers c ON c.id = w.customer_id
                 WHERE w.status = 'approved' AND c.collector_id = :col
                   AND (w.payable_from IS NULL OR w.payable_from <= NOW())
                 ORDER BY w.created_at",
                ['col' => (int) $collector['id']]
            )),
            // Baskets paid in full and waiting to be handed over. There is no finish
            // date to sort by any more, so the longest-paid-up come first.
            'packages' => array_map(static fn ($r) => [
                'id'       => (int) $r['id'],
                'customer' => $r['customer'],
                'stall'    => $r['stall'],
                'package'  => $r['package'],
                'items'    => (int) $r['items'],
            ], Database::select(
                "SELECT a.id, c.full_name AS customer, c.stall, p.name AS package,
                        (SELECT COUNT(*) FROM package_items pi WHERE pi.package_id = p.id) AS items
                 FROM accounts a
                 JOIN products pr ON pr.id = a.product_id
                 JOIN customers c ON c.id = a.customer_id
                 JOIN packages p ON p.id = a.package_id
                 WHERE pr.code = 'food_basket' AND a.status = 'matured' AND c.collector_id = :col
                 ORDER BY a.updated_at",
                ['col' => (int) $collector['id']]
            )),
        ]);
    }

    /** The collector handed the cash to the saver on the round. */
    public function deliverPayout(Request $request, string $id): void
    {
        $collector = $this->collector();
        $owns = Database::value(
            'SELECT 1 FROM withdrawals w JOIN customers c ON c.id = w.customer_id
             WHERE w.id = :id AND c.collector_id = :col',
            ['id' => (int) $id, 'col' => (int) $collector['id']]
        );
        if (!$owns) {
            throw HttpException::forbidden('That payout is not for one of your savers.');
        }
        (new \App\Service\WithdrawalService())->pay((int) $id, (int) $collector['id']);
        Response::ok(['delivered' => true]);
    }

    /** Upload a batch of postings the device queued while offline. */
    public function sync(Request $request): void
    {
        $collector = $this->collector();
        $queued = $request->input('postings', []);
        if (!is_array($queued)) {
            throw HttpException::badRequest('Send the queued postings as a list.');
        }
        if (count($queued) > 200) {
            throw HttpException::badRequest('Send at most 200 postings in one batch.');
        }

        $result = (new SyncService())->postings(array_values(array_filter($queued, 'is_array')), $collector);
        $result['round'] = (new SyncService())->snapshot($collector, date('Y-m-d'))['round'];
        Response::ok($result);
    }
}
