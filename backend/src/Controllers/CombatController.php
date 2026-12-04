<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Helpers\JsonResponder;
use App\Models\CombatModel;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * Controlador de Combate (RF01 y RF02 — Responsable: Pablo Naranjo).
 */
final class CombatController
{
    private CombatModel $combatModel;

    public function __construct(?CombatModel $combatModel = null)
    {
        $this->combatModel = $combatModel ?? new CombatModel();
    }

    /**
     * POST /api/combate/iniciar
     * Body JSON: { "alias": "Polito", "zoneId": "fcnm" }
     */
    public function startBattle(Request $request, Response $response): Response
    {
        return JsonResponder::send($response, [
            'ok' => false,
            'error' => 'Pendiente de implementar: POST /api/combate/iniciar (RF01/RF02 - Pablo Naranjo).',
        ], 501);
    }

    /**
     * RF01 (Lectura) — GET /api/combate/retos?zoneId=fcnm&tipo=mcq[&battleId=1]
     * Retorna atributos del jefe, intención actual y reto (mcq o bughunt) sin exponer la respuesta correcta.
     */
    public function getBossAndChallenges(Request $request, Response $response): Response
    {
        return JsonResponder::send($response, [
            'ok' => false,
            'error' => 'Pendiente de implementar: GET /api/combate/retos (RF01 - Pablo Naranjo).',
        ], 501);
    }

    /**
     * RF02 (Escritura) — POST /api/combate/turno
     * Body JSON: { "battleId": 1, "action": "answer_challenge|shield|debugger_skill|debugger_mcq", "answer": 1 }
     */
    public function executeTurn(Request $request, Response $response): Response
    {
        return JsonResponder::send($response, [
            'ok' => false,
            'error' => 'Pendiente de implementar: POST /api/combate/turno (RF02 - Pablo Naranjo).',
        ], 501);
    }
}
