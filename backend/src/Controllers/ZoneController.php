<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Helpers\JsonResponder;
use App\Models\ZoneModel;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * Controlador de Zonas y Exploración 2D (RF03 y RF04 — Responsable: Hivor Araujo).
 */
final class ZoneController
{
    private ZoneModel $zoneModel;

    public function __construct(?ZoneModel $zoneModel = null)
    {
        $this->zoneModel = $zoneModel ?? new ZoneModel();
    }

    /**
     * RF03 (Lectura) — GET /api/zonas?alias=Polito
     * Retorna catálogo de zonas, estado de desbloqueo/completado, matrices 12x8 y entidades.
     */
    public function listZones(Request $request, Response $response): Response
    {
        return JsonResponder::send($response, [
            'ok' => false,
            'error' => 'Pendiente de implementar: GET /api/zonas (RF03 - Hivor Araujo).',
        ], 501);
    }

    /**
     * RF03 (Lectura detalle) — GET /api/zonas/{zoneId}?alias=Polito
     * Retorna el mapa 2D, matriz de colisiones y NPCs/jefes de una zona específica.
     *
     * @param array<string, string> $args
     */
    public function getZoneDetail(Request $request, Response $response, array $args): Response
    {
        return JsonResponder::send($response, [
            'ok' => false,
            'error' => 'Pendiente de implementar: GET /api/zonas/' . ($args['zoneId'] ?? '') . ' (RF03 - Hivor Araujo).',
        ], 501);
    }

    /**
     * RF04 (Escritura) — POST /api/zonas/avance
     * Body JSON:
     *   - { "alias": "Polito", "action": "travel", "zoneId": "fcnm" }
     *   - { "alias": "Polito", "action": "interact_npc", "zoneId": "fcnm", "npcId": "npc_fcnm_guide" }
     *   - { "alias": "Polito", "action": "complete_zone", "zoneId": "fcnm" }
     */
    public function registerProgress(Request $request, Response $response): Response
    {
        return JsonResponder::send($response, [
            'ok' => false,
            'error' => 'Pendiente de implementar: POST /api/zonas/avance (RF04 - Hivor Araujo).',
        ], 501);
    }
}
