<?php
declare(strict_types=1);

namespace App\Api;

use App\Http\HttpException;
use App\Http\Request;
use App\Http\Response;
use App\Repository\PostingRepository;
use App\Repository\StaffRepository;
use App\Service\ResetService;
use App\Service\StaffService;
use App\Support\Uploads;

/** Staff and markets. Changing staff is super admin work. */
final class StaffController extends Controller
{
    public function index(Request $request): void
    {
        $this->admin();
        $staff = new StaffRepository();
        Response::ok([
            'staff'        => $staff->all($request->query('role')),
            'performance'  => $staff->collectorPerformance($request->query('date', date('Y-m-d'))),
            'markets'      => $staff->markets(),
        ]);
    }

    public function show(Request $request, string $id): void
    {
        $this->admin();
        $member = (new StaffRepository())->find((int) $id);
        if ($member === null) {
            throw HttpException::notFound('That staff member does not exist.');
        }
        $member['postings'] = (new PostingRepository())->all(['collector_id' => (int) $id, 'limit' => 10]);
        Response::ok($member);
    }

    public function store(Request $request): void
    {
        $this->superAdmin();
        $result = (new StaffService())->create([
            'full_name'          => $request->required('full_name'),
            'phone'              => $request->required('phone'),
            'role'               => (string) $request->enum('role', ['super_admin', 'admin', 'collector']),
            'email'              => $request->required('email'),
            'market_id'          => $request->optionalInt('market_id'),
            'daily_target'       => $request->optionalInt('daily_target') ?? 0,
            'password'           => $request->string('password'),
            'nin'                => $request->string('nin'),
            'state_of_origin'    => $request->string('state_of_origin'),
            'lga_of_origin'      => $request->string('lga_of_origin'),
            'state_of_residence' => $request->string('state_of_residence'),
            'home_address'       => $request->string('home_address'),
            'photo_path'         => Uploads::storePhoto('staff'),
        ], $this->actorId());
        Response::ok($result, 201);
    }

    public function activate(Request $request, string $id): void
    {
        $this->superAdmin();
        (new StaffService())->activate((int) $id, $this->actorId());
        Response::ok((new StaffRepository())->find((int) $id));
    }


    public function update(Request $request, string $id): void
    {
        $this->superAdmin();
        (new StaffService())->update((int) $id, $request->all(), $this->actorId());
        Response::ok((new StaffRepository())->find((int) $id));
    }

    public function status(Request $request, string $id): void
    {
        $this->superAdmin();
        (new StaffService())->setStatus(
            (int) $id,
            (string) $request->enum('status', ['active', 'on_leave', 'suspended']),
            $this->actorId()
        );
        Response::ok((new StaffRepository())->find((int) $id));
    }

    public function destroy(Request $request, string $id): void
    {
        $this->superAdmin();
        (new StaffService())->delete((int) $id, $this->actorId());
        Response::ok(['deleted' => true]);
    }

    /** Reset an admin password (admin types it) or a collector PIN (system-generated). */
    public function credential(Request $request, string $id): void
    {
        $this->superAdmin();
        (new StaffService())->resetCredential((int) $id, $request->string('secret'), $this->actorId());
        Response::ok(['reset' => true]);
    }

    /**
     * The office starts a collector's two-factor PIN reset. Returns the one-time code once,
     * for the office to read back to the collector by phone — it's never stored in plain text
     * or emailed. The PIN itself goes to the collector's email and isn't live until they
     * confirm it with that code.
     */
    public function sendCode(Request $request, string $id): void
    {
        $this->superAdmin();
        $result = (new ResetService())->sendCollectorCode((int) $id, $this->actorId());
        Response::ok($result);
    }

    /** Re-sends the email for a still-outstanding code — the OTP and countdown are unchanged. */
    public function resendCode(Request $request, string $id): void
    {
        $this->superAdmin();
        (new ResetService())->resendCollectorCode((int) $id, $this->actorId());
        Response::ok(['resent' => true]);
    }

    public function storeMarket(Request $request): void
    {
        $this->superAdmin();
        $result = (new StaffService())->createMarket(
            $request->required('name'),
            $request->required('lga'),
            $request->required('state'),
            $this->actorId()
        );
        Response::ok($result, 201);
    }

    public function destroyMarket(Request $request, string $id): void
    {
        $this->superAdmin();
        (new StaffService())->deleteMarket((int) $id, $this->actorId());
        Response::ok(['deleted' => true]);
    }
}
