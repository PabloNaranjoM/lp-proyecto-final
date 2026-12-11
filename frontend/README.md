# ESPOL Quest — Frontend (React + TypeScript + Vite)

Aplicación SPA en estilo retro *pixel art* conectada a la API REST de `backend/` (PHP 8 + Slim 4 + SQLite).

## 1. Requisitos previos
- **Node.js 18+** y **npm**
- Backend PHP levantado en `http://localhost:8080` (`composer start` dentro de `backend/`)

## 2. Puesta en marcha

En una terminal levanta el backend:
```bash
cd backend
composer start
```

En una segunda terminal levanta el frontend:
```bash
cd frontend
npm install
npm run dev
```

Abre `http://localhost:5173`. Vite redirige automáticamente las peticiones `/api/*` hacia `http://localhost:8080/api/*`.

### Comandos útiles
- `npm run dev` — Servidor de desarrollo con Hot Reload (`http://localhost:5173`).
- `npm run typecheck` — Verificación estática de tipos TypeScript (`tsc --noEmit`).
- `npm run build` — Compila y valida el bundle de producción en `dist/`.
- `npm test` — Ejecuta la suite de pruebas en **Vitest**.

## 3. División de archivos por integrante (Avance 2)

Cada integrante trabaja únicamente dentro de su carpeta en `src/features/` para evitar conflictos de merge en Git:

| Integrante | Requerimientos | Carpeta / Archivos propios | Endpoints consumidos |
| :--- | :--- | :--- | :--- |
| **Base compartida** | Acceso por alias, HUD, tema, audio y cliente API | `src/types/game.ts`, `src/api/client.ts`, `src/assets/*`, `src/audio/soundEngine.ts`, `src/components/*`, `src/features/menu/*`, `src/App.tsx` | `GET /api/health`<br>`POST /api/jugadores/login` |
| **Pablo Naranjo** | `RF01` y `RF02` | `src/features/combat/` (`CombatScreen.tsx` + estilos/subcomponentes + pruebas) | `POST /api/combate/iniciar`<br>`GET /api/combate/retos`<br>`POST /api/combate/turno` |
| **Hivor Araujo** | `RF03` y `RF04` | `src/features/exploration/` (`CampusMapScreen.tsx`, `ExplorationScreen.tsx` + estilos/subcomponentes + pruebas) | `GET /api/zonas`<br>`GET /api/zonas/{zoneId}`<br>`POST /api/zonas/avance` |
| **Josué Pacheco** | `RF05` y `RF06` | `src/features/profile/` (`ProfileScreen.tsx` + estilos/subcomponentes + pruebas) | `GET /api/progreso/perfil`<br>`POST /api/progreso/recompensas` |
