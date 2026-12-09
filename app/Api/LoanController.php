<?php
declare(strict_types=1);

namespace App\Api;

use App\Auth\Auth;
use App\Http\HttpException;
use App\Http\Request;
use App\Http\Response;
use App\Repository\LoanRepository;
use App\Service\LoanService;

/** Loan applications and the loan book. */
final class LoanController extends Controller
{
    public function index(Request $request): void
    {
        $this->admin();
        $loans = new LoanRepository();
        Response::ok([
            'loans'       => $loans->all($request->query('status')),
            'counts'      => $loans->countsByStatus(),
            'outstanding' => $loans->outstanding(),
            'states'      => LoanService::STATES,
        ]);
    }

    public function show(Request $request, string $id): void
    {
        $this->admin();
        $loan = (new LoanRepository())->find((int) $id);
        if ($loan === null) {
            throw HttpException::notFound('That loan does not exist.');
        }
        $loan['progress'] = (new LoanRepository())->kycProgress($loan['kyc']);
        Response::ok($loan);
    }

    public function store(Request $request): void
    {
        $this->admin();
        $kyc = $request->input('kyc', []);
        Response::ok((new LoanService())->create([
            // Micro credit (4% flat) or business goal (50%). The rate comes from the
            // product, so anything sent as interest_rate is ignored.
            'product'     => $request->string('product', 'micro_credit'),
            'customer_id' => $request->optionalInt('customer_id'),
            'group_id'    => $request->optionalInt('group_id'),
            'amount'      => $request->requiredInt('amount', 1),
            'term_months' => $request->requiredInt('term_months', 1),
            'purpose'     => $request->string('purpose'),
            'item_description' => $request->string('item_description'),
            'item_cost'   => $request->optionalInt('item_cost'),
            'status'      => (string) $request->enum('status', ['draft', 'pending'], 'pending'),
            'kyc'         => is_array($kyc) ? $kyc : [],
        ], $this->actorId()), 201);
    }

    /** The KYC form saves part by part as the admin fills it in. */
    public function saveKyc(Request $request, string $id): void
    {
        $this->admin();
        $loans = new LoanRepository();
        if ($loans->find((int) $id) === null) {
            throw HttpException::notFound('That loan does not exist.');
        }
        (new LoanService())->saveKyc((int) $id, $request->all());
        $loan = $loans->find((int) $id);
        Response::ok(['kyc' => $loan['kyc'], 'progress' => $loans->kycProgress($loan['kyc'])]);
    }

    public function approve(Request $request, string $id): void
    {
        $this->admin();
        Auth::requirePermission('approve_loans');
        (new LoanService())->approve((int) $id, $this->actorId());
        Response::ok((new LoanRepository())->find((int) $id));
    }

    public function decline(Request $request, string $id): void
    {
        $this->admin();
        Auth::requirePermission('approve_loans');
        (new LoanService())->decline((int) $id, $this->actorId(), $request->string('reason'));
        Response::ok((new LoanRepository())->find((int) $id));
    }

    public function disburse(Request $request, string $id): void
    {
        $this->admin();
        Auth::requirePermission('approve_loans');
        (new LoanService())->disburse((int) $id, $this->actorId());
        Response::ok((new LoanRepository())->find((int) $id));
    }

    public function repayment(Request $request, string $id): void
    {
        $user = $this->actor('admin', 'super_admin', 'collector');
        Response::ok((new LoanService())->recordRepayment(
            (int) $id,
            $request->requiredInt('amount', 1),
            (int) $user['id'],
            $user['role'] === 'collector' ? (int) $user['id'] : $request->optionalInt('collector_id')
        ));
    }
}
