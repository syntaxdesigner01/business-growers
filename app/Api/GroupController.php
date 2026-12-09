<?php
declare(strict_types=1);

namespace App\Api;

use App\Http\HttpException;
use App\Http\Request;
use App\Http\Response;
use App\Repository\GroupRepository;
use App\Service\GroupService;

/** Groups: the corporate holders behind group savings. */
final class GroupController extends Controller
{
    public function index(Request $request): void
    {
        $this->actor();
        $groups = new GroupRepository();
        Response::ok([
            'groups' => $groups->all([
                'status'    => $request->query('status'),
                'market_id' => $request->queryInt('market_id'),
                'search'    => $request->query('search'),
            ]),
            'counts' => $groups->counts(),
        ]);
    }

    public function show(Request $request, string $id): void
    {
        $this->actor();
        $group = (new GroupRepository())->find((int) $id);
        if ($group === null) {
            throw HttpException::notFound('That group does not exist.');
        }
        Response::ok($group);
    }

    public function store(Request $request): void
    {
        $this->admin();
        $result = (new GroupService())->create([
            'name'          => $request->required('name'),
            'kind'          => $request->string('kind', 'corporate'),
            'market_id'     => $request->optionalInt('market_id'),
            'contact_name'  => $request->string('contact_name'),
            'contact_phone' => $request->string('contact_phone'),
            'collector_id'  => $request->optionalInt('collector_id'),
            'status'        => $request->string('status', 'pending'),
        ], $this->actorId());

        Response::ok($result + ['group' => (new GroupRepository())->find($result['id'])], 201);
    }

    public function update(Request $request, string $id): void
    {
        $this->admin();
        $fields = [];
        foreach (['name', 'kind', 'contact_name', 'contact_phone'] as $key) {
            if ($request->input($key) !== null) {
                $fields[$key] = $request->string($key);
            }
        }
        foreach (['market_id', 'collector_id'] as $key) {
            if ($request->input($key) !== null) {
                $fields[$key] = $request->optionalInt($key);
            }
        }
        (new GroupService())->update((int) $id, $fields, $this->actorId());
        Response::ok((new GroupRepository())->find((int) $id));
    }

    /** Verify a group, pause it or close it. */
    public function status(Request $request, string $id): void
    {
        $this->admin();
        (new GroupService())->setStatus((int) $id, $request->required('status'), $this->actorId());
        Response::ok((new GroupRepository())->find((int) $id));
    }

    public function addMember(Request $request, string $id): void
    {
        $this->admin();
        (new GroupService())->addMember(
            (int) $id,
            $request->requiredInt('customer_id', 1),
            $request->string('role', 'member') ?? 'member',
            $this->actorId()
        );
        Response::ok((new GroupRepository())->find((int) $id), 201);
    }

    public function removeMember(Request $request, string $id, string $customerId): void
    {
        $this->admin();
        (new GroupService())->removeMember((int) $id, (int) $customerId, $this->actorId());
        Response::ok((new GroupRepository())->find((int) $id));
    }
}
