<?php
declare(strict_types=1);

namespace App\Api;

use App\Http\Request;
use App\Http\Response;
use App\Repository\RemittanceRepository;
use App\Service\RemittanceService;

/** Collectors hand in cash; the office confirms it, or marks it short or disputed. */
final class RemittanceController extends Controller
{
    public function index(Request $request): void
    {
        $user = $this->actor();
        $remittances = new RemittanceRepository();
        $collectorId = $user['role'] === 'collector' ? (int) $user['id'] : $request->queryInt('collector');

        Response::ok([
            'remittances' => $remittances->all($request->query('status'), $collectorId),
            'pending'     => $remittances->pendingCount(),
        ]);
    }

    /** Hand in cash for today's round. */
    public function store(Request $request): void
    {
        $collector = $this->collector();
        Response::ok((new RemittanceService())->handIn(
            $collector,
            $request->requiredInt('handed_in'),
            (string) $request->enum('method', ['cash', 'transfer'], 'cash'),
            $request->string('round_date'),
            $request->string('note')
        ), 201);
    }

    public function decide(Request $request, string $id): void
    {
        $this->admin();
        (new RemittanceService())->decide(
            (int) $id,
            (string) $request->enum('status', ['confirmed', 'short', 'disputed']),
            $this->actorId(),
            $request->string('note')
        );
        Response::ok((new RemittanceRepository())->find((int) $id));
    }
}
