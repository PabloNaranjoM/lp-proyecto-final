<?php

declare(strict_types=1);

use App\Config\Database;
use App\Controllers\CombatController;
use App\Controllers\PlayerController;
use App\Controllers\ProfileController;
use App\Controllers\ZoneController;
use App\Helpers\JsonResponder;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Psr\Http\Server\RequestHandlerInterface as RequestHandler;
use Slim\Factory\AppFactory;

require __DIR__ . '/../vendor/autoload.php';

$app = AppFactory::create();

// Parseo automático de JSON y enrutamiento
$app->addBodyParsingMiddleware();
$app->addRoutingMiddleware();

// Manejo de errores en formato JSON
$errorMiddleware = $app->addErrorMiddleware(true, true, true);
$errorHandler = $errorMiddleware->getDefaultErrorHandler();
if (method_exists($errorHandler, 'forceContentType')) {
    $errorHandler->forceContentType('application/json');
}

// Middleware CORS (último en agregarse = más externo, cubre también respuestas de error)
$app->add(function (Request $request, RequestHandler $handler): Response {
    $response = $handler->handle($request);

    return $response
        ->withHeader('Access-Control-Allow-Origin', '*')
        ->withHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, Origin, Authorization')
        ->withHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
});

// Responder preflight CORS
$app->options('/{routes:.+}', function (Request $request, Response $response): Response {
    return $response->withStatus(204);
});

// =========================================================================
// RUTAS BASE (COMPARTIDAS)
// =========================================================================
$app->get('/api/health', function (Request $request, Response $response): Response {
    try {
        $pdo = Database::getConnection();
        $zones = (int) $pdo->query('SELECT COUNT(*) FROM zones')->fetchColumn();
        $challenges = (int) $pdo->query('SELECT COUNT(*) FROM challenges')->fetchColumn();

        return JsonResponder::send($response, [
            'ok' => true,
            'service' => 'ESPOL Quest Backend API',
            'phpVersion' => PHP_VERSION,
            'database' => [
                'connected' => true,
                'zones' => $zones,
                'challenges' => $challenges,
            ],
        ]);
    } catch (\Throwable $e) {
        return JsonResponder::send($response, [
            'ok' => false,
            'error' => 'Error de conexión con SQLite. Ejecuta: composer db:init',
            'details' => $e->getMessage(),
        ], 500);
    }
});

$app->post('/api/jugadores/login', [PlayerController::class, 'login']);

// =========================================================================
// RF01 y RF02 — COMBATE (Pablo Naranjo)
// =========================================================================
$app->post('/api/combate/iniciar', [CombatController::class, 'startBattle']);
$app->get('/api/combate/retos', [CombatController::class, 'getBossAndChallenges']);
$app->post('/api/combate/turno', [CombatController::class, 'executeTurn']);

// =========================================================================
// RF03 y RF04 — ZONAS Y EXPLORACIÓN 2D (Hivor Araujo)
// =========================================================================
$app->get('/api/zonas', [ZoneController::class, 'listZones']);
$app->get('/api/zonas/{zoneId}', [ZoneController::class, 'getZoneDetail']);
$app->post('/api/zonas/avance', [ZoneController::class, 'registerProgress']);

// =========================================================================
// RF05 y RF06 — PERFIL, RANKING Y RECOMPENSAS (Josué Pacheco)
// =========================================================================
$app->get('/api/progreso/perfil', [ProfileController::class, 'getProfileAndRanking']);
$app->post('/api/progreso/recompensas', [ProfileController::class, 'claimOrEquip']);

$app->run();
