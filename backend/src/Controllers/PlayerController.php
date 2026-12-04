<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Helpers\JsonResponder;
use App\Models\PlayerModel;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * Controlador base compartido (acceso por alias, fuera de los RF individuales).
 */
final class PlayerController
{
    private PlayerModel $playerModel;

    public function __construct(?PlayerModel $playerModel = null)
    {
        $this->playerModel = $playerModel ?? new PlayerModel();
    }

    /**
     * POST /api/jugadores/login
     * Body JSON: { "alias": "Polito" }
     */
    public function login(Request $request, Response $response): Response
    {
        $body = JsonResponder::parseBody($request);
        $alias = trim((string) ($body['alias'] ?? ''));

        if ($alias === '') {
            return JsonResponder::send($response, [
                'ok' => false,
                'error' => 'El campo "alias" es obligatorio.',
            ], 400);
        }

        $result = $this->playerModel->loginOrCreate($alias);

        return JsonResponder::send($response, [
            'ok' => true,
            'existed' => $result['existed'],
            'player' => $result['player'],
        ], $result['existed'] ? 200 : 201);
    }
}
