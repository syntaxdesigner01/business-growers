<?php
declare(strict_types=1);

namespace App\Api;

use App\Http\HttpException;
use App\Http\Request;
use App\Http\Response;
use App\Repository\PackageRepository;
use App\Service\PackageService;
use App\Support\Audit;
use App\Support\Database;

/**
 * Food baskets: the catalogue in Settings, and the savers saving towards one.
 *
 * A saver on a basket holds an ordinary account, so the three actions below take an
 * account id. Cashing out pays the full balance — there is no fee.
 */
final class PackageController extends Controller
{
    public function index(Request $request): void
    {
        $this->actor();
        $packages = new PackageRepository();
        Response::ok([
            'packages'      => $packages->packages($request->query('active') === '1'),
            'subscriptions' => $packages->subscriptions(['status' => $request->query('status')]),
            'held'          => $packages->heldForPackages(),
            'ready'         => $packages->readyCount(),
            // Said out loud so no screen has to infer it: cashing out costs nothing.
            'cash_out_fee'  => 0,
        ]);
    }

    /** Put a saver on a package — at onboarding or any time later. */
    public function subscribe(Request $request): void
    {
        $user = $this->actor('admin', 'super_admin', 'collector');
        Response::ok((new PackageService())->subscribe(
            $request->requiredInt('customer_id', 1),
            $request->requiredInt('package_id', 1),
            (int) $user['id'],
            $request->string('started_on')
        ), 201);
    }

    public function deliver(Request $request, string $id): void
    {
        $this->admin();
        (new PackageService())->deliver((int) $id, $this->actorId());
        Response::ok((new PackageRepository())->findSubscription((int) $id));
    }

    /** Removes a package assignment with nothing saved toward it yet — a correction, not a cash-out. */
    public function cancel(Request $request, string $id): void
    {
        $this->admin();
        (new PackageService())->cancel((int) $id, $this->actorId());
        Response::ok(['removed' => true]);
    }

    public function cashOut(Request $request, string $id): void
    {
        $this->admin();
        $result = (new PackageService())->cashOut((int) $id, $this->actorId());
        Response::ok($result + ['subscription' => (new PackageRepository())->findSubscription((int) $id)]);
    }

    /** Settings → Package setup. The office defines the packages; savers cannot. */
    public function store(Request $request): void
    {
        $this->superAdmin();
        $items = $request->input('items', []);
        if (!is_array($items) || $items === []) {
            throw HttpException::badRequest('List the items in the package.');
        }

        $id = Database::transaction(function () use ($request, $items) {
            $packageId = Database::insert('packages', [
                'name'         => $request->required('name'),
                'daily_amount' => $request->requiredInt('daily_amount', 1),
                'days_total'   => $request->requiredInt('days_total', 1),
                'active'       => 1,
            ]);
            $this->replaceItems($packageId, $items);
            return $packageId;
        });

        Audit::log($this->actorId(), 'package.create', 'package:' . $id);
        Response::ok(['id' => $id], 201);
    }

    public function update(Request $request, string $id): void
    {
        $this->superAdmin();
        $packageId = (int) $id;

        Database::transaction(function () use ($request, $packageId) {
            $data = [];
            foreach (['name' => 'string', 'daily_amount' => 'int', 'days_total' => 'int', 'active' => 'bool'] as $key => $type) {
                if ($request->input($key) === null) {
                    continue;
                }
                $data[$key] = match ($type) {
                    'int'  => $request->requiredInt($key, 1),
                    'bool' => $request->input($key) ? 1 : 0,
                    default => $request->required($key),
                };
            }
            if ($data !== []) {
                Database::update('packages', $data, 'id = :id', ['id' => $packageId]);
            }
            $items = $request->input('items');
            if (is_array($items) && $items !== []) {
                Database::execute('DELETE FROM package_items WHERE package_id = :id', ['id' => $packageId]);
                $this->replaceItems($packageId, $items);
            }
        });

        Audit::log($this->actorId(), 'package.update', 'package:' . $packageId);
        $packages = array_values(array_filter(
            (new PackageRepository())->packages(),
            static fn ($p) => $p['id'] === $packageId
        ));
        Response::ok($packages[0] ?? null);
    }

    /** @param list<mixed> $items either plain strings or {item, quantity} objects */
    private function replaceItems(int $packageId, array $items): void
    {
        $order = 0;
        foreach ($items as $item) {
            $name = is_array($item) ? ($item['item'] ?? '') : (string) $item;
            if (trim((string) $name) === '') {
                continue;
            }
            Database::insert('package_items', [
                'package_id' => $packageId,
                'item'       => (string) $name,
                'quantity'   => is_array($item) ? (string) ($item['quantity'] ?? '1') : '1',
                'sort_order' => ++$order,
            ]);
        }
    }
}
