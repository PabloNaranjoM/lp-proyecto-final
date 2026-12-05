<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Helpers\JsonResponder;
use App\Models\CombatModel;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

final class CombatController
{
    private CombatModel $combatModel;

    public function __construct(?CombatModel $combatModel = null)
    {
        $this->combatModel = $combatModel ?? new CombatModel();
    }

    // POST /api/combate/iniciar
    public function startBattle(Request $request, Response $response): Response
    {
        $body = JsonResponder::parseBody($request);
        $alias = trim((string) ($body['alias'] ?? ''));
        $zoneId = trim((string) ($body['zoneId'] ?? ''));

        if ($alias === '' || $zoneId === '') {
            return JsonResponder::send($response, [
                'ok' => false,
                'error' => 'Los campos "alias" y "zoneId" son obligatorios.',
            ], 400);
        }

        return $this->respondFromModel($response, $this->combatModel->startBattle($alias, $zoneId));
    }

    // RF01: GET /api/combate/retos?zoneId=fcnm  o  ?battleId=1&tipo=mcq|bughunt
    public function getBossAndChallenges(Request $request, Response $response): Response
    {
        $params = $request->getQueryParams();
        $battleIdRaw = $params['battleId'] ?? null;
        $zoneId = trim((string) ($params['zoneId'] ?? ''));
        $tipo = trim((string) ($params['tipo'] ?? ''));

        if ($battleIdRaw !== null && $battleIdRaw !== '') {
            if (!ctype_digit((string) $battleIdRaw) || (int) $battleIdRaw <= 0) {
                return JsonResponder::send($response, [
                    'ok' => false,
                    'error' => 'El parámetro "battleId" debe ser un entero positivo.',
                ], 400);
            }
            if ($tipo === '') {
                return JsonResponder::send($response, [
                    'ok' => false,
                    'error' => 'Cuando envías "battleId", el parámetro "tipo" (mcq o bughunt) es obligatorio.',
                ], 400);
            }

            $result = $this->combatModel->drawChallengeForBattle((int) $battleIdRaw, $tipo);
            return $this->respondFromModel($response, $result);
        }

        if ($zoneId !== '') {
            return $this->respondFromModel($response, $this->combatModel->getBossAndChallengesByZone($zoneId));
        }

        return JsonResponder::send($response, [
            'ok' => false,
            'error' => 'Debes enviar ?zoneId=fcnm o bien ?battleId=1&tipo=mcq|bughunt.',
        ], 400);
    }

    // RF02: POST /api/combate/turno
    public function executeTurn(Request $request, Response $response): Response
    {
        $body = JsonResponder::parseBody($request);
        $battleIdRaw = $body['battleId'] ?? null;
        $action = trim((string) ($body['action'] ?? ''));

        if (!is_int($battleIdRaw) && !(is_string($battleIdRaw) && ctype_digit($battleIdRaw))) {
            return JsonResponder::send($response, [
                'ok' => false,
                'error' => 'El campo "battleId" es obligatorio y debe ser un entero positivo.',
            ], 400);
        }

        $battleId = (int) $battleIdRaw;
        if ($battleId <= 0 || $action === '') {
            return JsonResponder::send($response, [
                'ok' => false,
                'error' => 'Los campos "battleId" y "action" son obligatorios.',
            ], 400);
        }

        $result = $this->combatModel->executeTurn($battleId, $action, $body['answer'] ?? null);
        return $this->respondFromModel($response, $result);
    }

    private function respondFromModel(Response $response, array $result): Response
    {
        $status = (int) ($result['status'] ?? ($result['ok'] ? 200 : 400));
        unset($result['status']);

        return JsonResponder::send($response, $result, $status);
    }
}
