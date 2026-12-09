<?php
declare(strict_types=1);

namespace App\Api;

use App\Http\Request;
use App\Http\Response;
use App\Repository\WithdrawalRepository;
use App\Service\WithdrawalService;

/** Withdrawals: pending → approved → paid, or declined. */
final class WithdrawalController extends Controller
{
    public function index(Request $request): void
    {
        $this->admin();
        $withdrawals = new WithdrawalRepository();
        Response::ok([
            'withdrawals' => $withdrawals->all($request->query('status')),
            'counts'      => $withdrawals->countsByStatus(),
            'waiting_on_notice' => $withdrawals->waitingOnNotice(),
            'interest_due'      => $withdrawals->interestDue(),
        ]);
    }

    public function store(Request $request): void
    {
        $this->admin();
        Response::ok((new WithdrawalService())->request([
            'account_id'  => $request->requiredInt('account_id', 1),
            'amount'      => $request->requiredInt('amount', 1),
            'method'      => (string) $request->enum('method', ['cash', 'transfer'], 'cash'),
            'bank_name'   => $request->string('bank_name'),
            'account_no'  => $request->string('account_no'),
            // Breaking an agreed term pays the balance with no interest; the UI asks
            // the saver to confirm that before sending this.
            'allow_early' => (bool) $request->input('allow_early', false),
        ], $this->actorId()), 201);
    }

    public function approve(Request $request, string $id): void
    {
        $this->permitted();
        (new WithdrawalService())->approve((int) $id, $this->actorId());
        Response::ok((new WithdrawalRepository())->find((int) $id));
    }

    public function decline(Request $request, string $id): void
    {
        $this->permitted();
        (new WithdrawalService())->decline((int) $id, $this->actorId());
        Response::ok((new WithdrawalRepository())->find((int) $id));
    }

    public function pay(Request $request, string $id): void
    {
        $this->permitted();
        (new WithdrawalService())->pay((int) $id, $this->actorId());
        Response::ok((new WithdrawalRepository())->find((int) $id));
    }

    public function reopen(Request $request, string $id): void
    {
        $this->permitted();
        (new WithdrawalService())->reopen((int) $id, $this->actorId());
        Response::ok((new WithdrawalRepository())->find((int) $id));
    }

    /** Deciding a payout is gated by the roles matrix, not just by being an admin. */
    private function permitted(): array
    {
        $this->admin();
        return \App\Auth\Auth::requirePermission('approve_withdrawals');
    }
}
