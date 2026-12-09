<?php
declare(strict_types=1);

namespace App\Api;

use App\Http\HttpException;
use App\Http\Request;
use App\Http\Response;
use App\Repository\AccountRepository;
use App\Service\AccountService;
use App\Support\Database;

/** Accounts: what savers and groups hold, and the actions that open, close or carry one on. */
final class AccountController extends Controller
{
    public function index(Request $request): void
    {
        $user = $this->actor();
        $accounts = new AccountRepository();

        $filters = [
            'product'     => $request->query('product'),
            'status'      => $request->query('status'),
            'holder'      => $request->query('holder'),
            'customer_id' => $request->queryInt('customer_id'),
            'group_id'    => $request->queryInt('group_id'),
            'maturing_in' => $request->queryInt('maturing_in'),
            'search'      => $request->query('search'),
        ];
        // A collector only ever sees their own round.
        if ($user['role'] === 'collector') {
            $filters['collector_id'] = (int) $user['id'];
        }

        Response::ok([
            'accounts'   => $accounts->all($filters),
            'counts'     => $accounts->counts(),
            'by_product' => $accounts->countsByProduct(),
            'held'       => $accounts->heldTotal(),
            'maturing'   => $accounts->maturing(30),
        ]);
    }

    public function show(Request $request, string $id): void
    {
        $this->actor();
        $account = (new AccountRepository())->find((int) $id);
        if ($account === null) {
            throw HttpException::notFound('That account does not exist.');
        }
        Response::ok($account);
    }

    /** Open an account against a product. */
    public function store(Request $request): void
    {
        $user = $this->admin();
        $result = (new AccountService())->open([
            'product'       => $request->required('product'),
            'customer_id'   => $request->optionalInt('customer_id'),
            'group_id'      => $request->optionalInt('group_id'),
            'term_months'   => $request->optionalInt('term_months') ?? 0,
            'target_amount' => $request->optionalInt('target_amount'),
            'principal'     => $request->optionalInt('principal') ?? 0,
            'package_id'    => $request->optionalInt('package_id'),
            'collector_id'  => $request->optionalInt('collector_id'),
            'opened_on'     => $request->string('opened_on'),
            'note'          => $request->string('note'),
        ], (int) $user['id']);

        Response::ok($result + ['account' => (new AccountRepository())->find($result['id'])], 201);
    }

    /**
     * Only the loose details. The product, term and rate are the agreement and are
     * fixed when the account opens — there is deliberately no way to edit them here.
     */
    public function update(Request $request, string $id): void
    {
        $this->admin();
        $accountId = (int) $id;

        $data = [];
        if ($request->input('target_amount') !== null) {
            $data['target_amount'] = $request->requiredInt('target_amount', 1);
        }
        if ($request->input('collector_id') !== null) {
            $data['collector_id'] = $request->optionalInt('collector_id');
        }
        if ($request->input('note') !== null) {
            $data['note'] = $request->string('note');
        }
        if ($data !== []) {
            Database::update('accounts', $data, 'id = :id', ['id' => $accountId]);
            \App\Support\Audit::log($this->actorId(), 'account.update', 'account:' . $accountId, array_keys($data));
        }

        Response::ok((new AccountRepository())->find($accountId));
    }

    /** Close the account and raise the payout: balance plus interest, nothing deducted. */
    public function close(Request $request, string $id): void
    {
        $this->admin();
        $result = (new AccountService())->close(
            (int) $id,
            $this->actorId(),
            (bool) $request->input('allow_early', false)
        );
        Response::ok($result + ['account' => (new AccountRepository())->find((int) $id)]);
    }

    /** Carry it into a fresh term instead of paying out. No fee. */
    public function rollOver(Request $request, string $id): void
    {
        $this->admin();
        $result = (new AccountService())->rollOver(
            (int) $id,
            $this->actorId(),
            $request->optionalInt('term_months')
        );
        Response::ok($result + ['account' => (new AccountRepository())->find($result['account_id'])]);
    }

    /** Remove an account opened by mistake — only while nothing has gone into it. */
    public function cancel(Request $request, string $id): void
    {
        $this->admin();
        (new AccountService())->cancel((int) $id, $this->actorId());
        Response::ok(['removed' => true]);
    }
}
