<?php
declare(strict_types=1);

namespace App\Api;

use App\Auth\Auth;
use App\Http\HttpException;
use App\Http\Request;
use App\Http\Response;
use App\Repository\PostingRepository;
use App\Service\SavingsService;

/** The posting ledger. Postings are approved, declined or reversed — never deleted. */
final class PostingController extends Controller
{
    public function index(Request $request): void
    {
        $user = $this->actor();
        $postings = new PostingRepository();

        Response::ok([
            'postings' => $postings->all([
                'status'       => $request->query('status'),
                'collector_id' => $user['role'] === 'collector' ? (int) $user['id'] : $request->queryInt('collector'),
                'customer_id'  => $request->queryInt('customer'),
                'account_id'   => $request->queryInt('account'),
                'product'      => $request->query('product'),
                'date'         => $request->query('date'),
                'limit'        => $request->queryInt('limit', 200),
            ]),
            'pending' => $postings->pendingCount(),
        ]);
    }

    /** Post collection — from the admin modal or straight from a collector who is online. */
    public function store(Request $request): void
    {
        $user = $this->actor('admin', 'super_admin', 'collector');
        $isCollector = $user['role'] === 'collector';
        if ($isCollector && !Auth::can('post_collections')) {
            throw HttpException::forbidden('Your role cannot post collections.');
        }

        $collectorId = $isCollector ? (int) $user['id'] : ($request->optionalInt('collector_id') ?? (int) $user['id']);

        $result = (new SavingsService())->post([
            // A posting names its account: a saver may hold several, so nothing is guessed.
            'account_id'   => $request->requiredInt('account_id', 1),
            // Only meaningful on a group's account: which member handed the money in.
            'customer_id'  => $request->optionalInt('customer_id'),
            'collector_id' => $collectorId,
            'amount'       => $request->requiredInt('amount', 1),
            'method'       => (string) $request->enum('method', ['cash', 'transfer'], 'cash'),
            'channel'      => (string) $request->enum('channel', ['collector', 'office', 'transfer'], $isCollector ? 'collector' : 'office'),
            // Paying several days at once is just a bigger amount, and a backdated
            // posting carries the date it was actually taken.
            'posted_at'    => $request->string('posted_at'),
            'note'         => $request->string('note'),
            'reference'    => $request->string('reference'),
        ], (int) $user['id']);

        Response::ok($result, 201);
    }

    public function approve(Request $request, string $id): void
    {
        $this->admin();
        (new SavingsService())->approve((int) $id, $this->actorId());
        Response::ok((new PostingRepository())->find((int) $id));
    }

    public function decline(Request $request, string $id): void
    {
        $this->admin();
        (new SavingsService())->decline((int) $id, $this->actorId(), $request->string('note'));
        Response::ok((new PostingRepository())->find((int) $id));
    }

    public function reverse(Request $request, string $id): void
    {
        $this->admin();
        (new SavingsService())->reverse((int) $id, $this->actorId(), $request->string('note'));
        Response::ok((new PostingRepository())->find((int) $id));
    }
}
