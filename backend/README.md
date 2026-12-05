# ESPOL Quest — Backend API (PHP 8 + Slim 4 + SQLite)

API REST ligera con patrón MVC adaptado, persistencia en SQLite vía PDO y tipado estricto (`declare(strict_types=1)`).

## 1. Requisitos previos
- **PHP 8.2+** con extensiones habilitadas en `php.ini`: `pdo_sqlite`, `sqlite3`, `openssl`, `mbstring`, `zip`, `curl`.
- **Composer 2.x**

## 2. Puesta en marcha (en 3 comandos)

```bash
cd backend
composer install
composer db:fresh
composer start
```

El servidor quedará activo en `http://localhost:8080`.

### Comandos útiles
- `composer db:init` — Inicializa la BD SQLite si aún no existe.
- `composer db:fresh` — Borra y recrea `database/espol_quest.sqlite` con los datos semilla.
- `composer start` — Levanta el servidor local de PHP en `http://localhost:8080`.
- `composer test` — Ejecuta las pruebas de PHPUnit.

## 3. División de archivos por integrante

Cada integrante implementa sus 2 requerimientos en su propio `Controller` y `Model` para evitar conflictos en Git:

| Integrante | Requerimientos | Archivos propios | Endpoints |
| :--- | :--- | :--- | :--- |
| **Base compartida** | Acceso por alias | `src/Models/PlayerModel.php`<br>`src/Controllers/PlayerController.php` | `GET /api/health`<br>`POST /api/jugadores/login` |
| **Pablo Naranjo** | `RF01` (GET) y `RF02` (POST) | `src/Models/CombatModel.php`<br>`src/Models/CombatEngine.php`<br>`src/Controllers/CombatController.php` | `POST /api/combate/iniciar`<br>`GET /api/combate/retos`<br>`POST /api/combate/turno` |
| **Hivor Araujo** | `RF03` (GET) y `RF04` (POST) | `src/Models/ZoneModel.php`<br>`src/Controllers/ZoneController.php` | `GET /api/zonas`<br>`GET /api/zonas/{zoneId}`<br>`POST /api/zonas/avance` |
| **Josué Pacheco** | `RF05` (GET) y `RF06` (POST) | `src/Models/ProfileModel.php`<br>`src/Controllers/ProfileController.php` | `GET /api/progreso/perfil`<br>`POST /api/progreso/recompensas` |

## 4. Prueba rápida

1. Verificar salud de la API:
   `GET http://localhost:8080/api/health`
2. Ingresar o crear jugador por alias:
   `POST http://localhost:8080/api/jugadores/login`
   ```json
   { "alias": "Polito" }
   ```
