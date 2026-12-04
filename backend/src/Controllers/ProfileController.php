<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Helpers\JsonResponder;
use App\Models\ProfileModel;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * Controlador de Perfil, Ranking y Recompensas (RF05 y RF06 — Responsable: Josué Pacheco).
 */
final class ProfileController
{
    private ProfileModel $profileModel;

    public function __construct(?ProfileModel $profileModel = null)
    {
        $this->profileModel = $profileModel ?? new ProfileModel();
    }

    /**
     * RF05 (Lectura) — GET /api/progreso/perfil?alias=Polito
     * Retorna perfil, nivel, XP, precisión, mejoras disponibles/equipadas y ranking general.
     */
    public function getProfileAndRanking(Request $request, Response $response): Response
    {
        return JsonResponder::send($response, [
            'ok' => false,
            'error' => 'Pendiente de implementar: GET /api/progreso/perfil (RF05 - Josué Pacheco).',
        ], 501);
    }

    /**
     * RF06 (Escritura) — POST /api/progreso/recompensas
     * Body JSON:
     *   - { "alias": "Polito", "action": "claim_faculty", "zoneId": "fcnm" }
     *   - { "alias": "Polito", "action": "buy_upgrade", "upgradeId": "upg_hp" }
     *   - { "alias": "Polito", "action": "toggle_upgrade", "upgradeId": "upg_hp", "equipped": true }
     */
    public function claimOrEquip(Request $request, Response $response): Response
    {
        return JsonResponder::send($response, [
            'ok' => false,
            'error' => 'Pendiente de implementar: POST /api/progreso/recompensas (RF06 - Josué Pacheco).',
        ], 501);
    }
}
