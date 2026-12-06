<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Helpers\JsonResponder;
use App\Models\ZoneModel;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * Controlador de zonas y exploración.
 * RF03 y RF04 - Hivor Araujo.
 */
final class ZoneController
{
    private ZoneModel $zoneModel;

    public function __construct(?ZoneModel $zoneModel = null)
    {
        $this->zoneModel = $zoneModel ?? new ZoneModel();
    }

    // RF03: GET /api/zonas?alias=Polito
    public function listZones(
        Request $request,
        Response $response
    ): Response {
        $params = $request->getQueryParams();
        $alias = $params['alias'] ?? '';

        if (!is_string($alias) || trim($alias) === '') {
            return JsonResponder::send($response, [
                'ok' => false,
                'error' => 'El alias es obligatorio.'
            ], 400);
        }

        $result = $this->zoneModel->listZones(trim($alias));

        return $this->respondFromModel($response, $result);
    }

    // RF03: GET /api/zonas/{zoneId}?alias=Polito
    public function getZoneDetail(
        Request $request,
        Response $response,
        array $args
    ): Response {
        $params = $request->getQueryParams();
        $alias = $params['alias'] ?? '';
        $zoneId = $args['zoneId'] ?? '';

        if (!is_string($alias) || trim($alias) === '') {
            return JsonResponder::send($response, [
                'ok' => false,
                'error' => 'El alias es obligatorio.'
            ], 400);
        }

        $result = $this->zoneModel->getZoneDetail(
            trim($alias),
            $zoneId
        );

        return $this->respondFromModel($response, $result);
    }

    // RF04: POST /api/zonas/avance
    // Se implementará en la siguiente etapa.
    public function registerProgress(
        Request $request,
        Response $response
    ): Response {
        return JsonResponder::send($response, [
            'ok' => false,
            'error' => 'Pendiente de implementar RF04.'
        ], 501);
    }

    private function respondFromModel(
        Response $response,
        array $result
    ): Response {
        $status = (int) (
            $result['status'] ?? ($result['ok'] ? 200 : 400)
        );

        unset($result['status']);

        return JsonResponder::send(
            $response,
            $result,
            $status
        );
    }
}
