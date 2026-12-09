<?php
declare(strict_types=1);

namespace App\Api;

use App\Auth\Auth;
use App\Http\HttpException;
use App\Http\Request;
use App\Http\Response;
use App\Repository\CustomerRepository;
use App\Repository\PackageRepository;
use App\Repository\PostingRepository;
use App\Service\CustomerService;
use App\Support\Database;
use App\Support\Uploads;

/** Savers: the Customers table, Onboarding and Manage savings. */
final class CustomerController extends Controller
{
    public function index(Request $request): void
    {
        $user = $this->actor();
        $customers = new CustomerRepository();

        // A collector only ever sees their own round.
        $collectorId = $user['role'] === 'collector'
            ? (int) $user['id']
            : $request->queryInt('collector_id');

        Response::ok([
            'customers' => $customers->all([
                'status'       => $request->query('status'),
                'collector_id' => $collectorId,
                'market_id'    => $request->queryInt('market_id'),
                'search'       => $request->query('q'),
            ]),
            'counts' => $customers->counts(),
        ]);
    }

    /** The light list behind the searchable saver pickers. */
    public function picker(Request $request): void
    {
        $user = $this->actor();
        $collectorId = $user['role'] === 'collector' ? (int) $user['id'] : $request->queryInt('collector_id');
        Response::ok((new CustomerRepository())->pickList($collectorId));
    }

    /** The detail drawer: the saver, their payments and any package. */
    public function show(Request $request, string $id): void
    {
        $this->actor();
        $customer = (new CustomerRepository())->find((int) $id);
        if ($customer === null) {
            throw HttpException::notFound('That saver does not exist.');
        }
        $customer['postings'] = (new PostingRepository())->all(['customer_id' => (int) $id, 'limit' => 20]);
        $customer['packages'] = (new PackageRepository())->subscriptions(['customer_id' => (int) $id]);
        $customer['kyc'] = Database::first('SELECT * FROM customer_kyc WHERE customer_id = :id', ['id' => (int) $id]);
        Response::ok($customer);
    }

    public function store(Request $request): void
    {
        $user = $this->actor('admin', 'super_admin', 'collector');
        if ($user['role'] === 'collector' && !Auth::can('request_new_saver')) {
            throw HttpException::forbidden('Your role cannot add savers.');
        }

        $result = (new CustomerService())->create([
            'full_name'    => $request->required('full_name'),
            'phone'        => $request->required('phone'),
            // Optional — most savers don't have one. When they do, it's how the office
            // reaches them for onboarding/savings notices (MessageService::trySend).
            'email'        => $request->string('email'),
            'market_id'    => (int) ($request->optionalInt('market_id') ?? $user['market_id'] ?? 0),
            'stall'        => $request->string('stall'),
            'trade'        => $request->string('trade'),
            'collector_id' => $request->optionalInt('collector_id'),
            // Optional: open the saver's first account in the same breath. There is no
            // daily amount to agree — they put in what they like, when they like.
            'account'      => $this->accountFrom($request),
        ], $user);

        Response::ok($result, 201);
    }

    public function update(Request $request, string $id): void
    {
        $this->admin();
        (new CustomerService())->update((int) $id, $request->all(), $this->actorId());
        Response::ok((new CustomerRepository())->find((int) $id));
    }

    public function verify(Request $request, string $id): void
    {
        $this->admin();
        (new CustomerService())->verify((int) $id, $this->actorId());
        Response::ok((new CustomerRepository())->find((int) $id));
    }

    public function status(Request $request, string $id): void
    {
        $this->admin();
        (new CustomerService())->setStatus((int) $id, (string) $request->enum('status', ['active', 'paused', 'closed']), $this->actorId());
        Response::ok((new CustomerRepository())->find((int) $id));
    }

    public function decline(Request $request, string $id): void
    {
        $this->admin();
        (new CustomerService())->decline((int) $id, $this->actorId());
        Response::ok((new CustomerRepository())->find((int) $id));
    }

    /** Full KYC — filled in by the office. Multipart so a photo can ride along. */
    public function kyc(Request $request, string $id): void
    {
        $this->admin();
        (new CustomerService())->updateKyc((int) $id, [
            'bvn'                => $request->string('bvn'),
            'nin'                => $request->string('nin'),
            'state_of_origin'    => $request->string('state_of_origin'),
            'lga_of_origin'      => $request->string('lga_of_origin'),
            'state_of_residence' => $request->string('state_of_residence'),
            'home_address'       => $request->string('home_address'),
            'photo_path'         => Uploads::storePhoto('customers'),
        ], $this->actorId());
        Response::ok(['saved' => true]);
    }

    /**
     * Pulls an optional opening account off the add-saver form. Accepts either a nested
     * `account` object or flat fields, because the admin form and the collector app
     * post them differently.
     */
    private function accountFrom(Request $request): ?array
    {
        $nested = $request->input('account');
        if (is_array($nested) && !empty($nested['product'])) {
            return [
                'product'       => (string) $nested['product'],
                'term_months'   => (int) ($nested['term_months'] ?? 0),
                'target_amount' => isset($nested['target_amount']) ? (int) $nested['target_amount'] : null,
                'package_id'    => isset($nested['package_id']) ? (int) $nested['package_id'] : null,
                'principal'     => (int) ($nested['principal'] ?? 0),
            ];
        }

        $product = $request->string('product');
        if ($product === null || $product === '') {
            return null;
        }
        return [
            'product'       => $product,
            'term_months'   => $request->optionalInt('term_months') ?? 0,
            'target_amount' => $request->optionalInt('target_amount'),
            'package_id'    => $request->optionalInt('package_id'),
            'principal'     => $request->optionalInt('principal') ?? 0,
        ];
    }
}
