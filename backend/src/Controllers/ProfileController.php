<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Helpers\JsonResponder;
use App\Models\ProfileModel;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use RuntimeException;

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
        $queryParams = $request->getQueryParams();
        $alias = (string) ($queryParams['alias'] ?? '');

        try {
            $payload = $this->profileModel->getProfileAndRanking($alias);
            return JsonResponder::send($response, $payload, 200);
        } catch (RuntimeException $e) {
            $status = ($e->getCode() >= 400 && $e->getCode() < 600) ? $e->getCode() : 400;
            return JsonResponder::send($response, [
                'ok' => false,
                'error' => $e->getMessage(),
            ], $status);
        }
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
        $body = $request->getParsedBody();
        if (!is_array($body)) {
            $body = json_decode((string) $request->getBody(), true);
        }

        if (!is_array($body)) {
            return JsonResponder::send($response, [
                'ok' => false,
                'error' => 'Cuerpo JSON inválido o vacío.',
            ], 400);
        }

        $alias = (string) ($body['alias'] ?? '');
        $action = trim((string) ($body['action'] ?? ''));

        try {
            $result = match ($action) {
                'claim_faculty' => $this->profileModel->claimFacultyReward(
                    $alias,
                    (string) ($body['zoneId'] ?? '')
                ),
                'buy_upgrade' => $this->profileModel->buyUpgrade(
                    $alias,
                    (string) ($body['upgradeId'] ?? '')
                ),
                'toggle_upgrade' => $this->handleToggleUpgrade($alias, $body),
                default => throw new RuntimeException(
                    'Acción no válida. Valores permitidos: claim_faculty, buy_upgrade, toggle_upgrade.',
                    400
                ),
            };

            return JsonResponder::send($response, $result, 200);
        } catch (RuntimeException $e) {
            $status = ($e->getCode() >= 400 && $e->getCode() < 600) ? $e->getCode() : 400;
            return JsonResponder::send($response, [
                'ok' => false,
                'error' => $e->getMessage(),
            ], $status);
        }
    }

    /**
     * @param array<string, mixed> $body
     * @return array<string, mixed>
     */
    private function handleToggleUpgrade(string $alias, array $body): array
    {
        if (!array_key_exists('equipped', $body) || !is_bool($body['equipped'])) {
            throw new RuntimeException('El campo booleano equipped (true/false) es obligatorio.', 400);
        }

        return $this->profileModel->toggleUpgrade(
            $alias,
            (string) ($body['upgradeId'] ?? ''),
            $body['equipped']
        );
    }
}