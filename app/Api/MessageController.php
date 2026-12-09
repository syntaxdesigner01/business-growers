<?php
declare(strict_types=1);

namespace App\Api;

use App\Http\Request;
use App\Http\Response;
use App\Repository\MessageRepository;
use App\Service\MessageService;

/** Communication: queue SMS or email to one saver, a market or everyone. */
final class MessageController extends Controller
{
    public function index(Request $request): void
    {
        $this->admin();
        $messages = new MessageRepository();
        Response::ok([
            'messages' => $messages->all($request->query('channel'), $request->queryInt('limit', 100) ?? 100),
            'stats'    => $messages->stats(),
        ]);
    }

    public function store(Request $request): void
    {
        $this->admin();
        Response::ok((new MessageService())->queue(
            (string) $request->enum('channel', ['sms', 'whatsapp', 'in_app'], 'sms'),
            $request->required('audience'),
            $request->required('body'),
            $this->actorId()
        ), 201);
    }

    /** "This will reach 412 savers" before anything is sent. */
    public function audience(Request $request): void
    {
        $this->admin();
        Response::ok(['recipients' => (new MessageService())->resolve($request->required('audience'))]);
    }
}
