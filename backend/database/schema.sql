PRAGMA foreign_keys = ON;

-- 1. Jugadores (acceso base por alias)
CREATE TABLE IF NOT EXISTS players (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    alias TEXT NOT NULL UNIQUE,
    xp INTEGER NOT NULL DEFAULT 0,
    coins INTEGER NOT NULL DEFAULT 20,
    current_zone_id TEXT NOT NULL DEFAULT 'lago',
    answered_count INTEGER NOT NULL DEFAULT 0,
    correct_count INTEGER NOT NULL DEFAULT 0,
    battles_won INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Zonas del campus (Hub + 3 facultades con matrices, NPCs y jefes en JSON)
CREATE TABLE IF NOT EXISTS zones (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    short_name TEXT NOT NULL,
    theme TEXT NOT NULL,
    topic TEXT NOT NULL,
    description TEXT NOT NULL,
    objective TEXT NOT NULL,
    order_index INTEGER NOT NULL,
    next_zone_id TEXT NULL,
    reward_xp INTEGER NOT NULL DEFAULT 0,
    reward_coins INTEGER NOT NULL DEFAULT 0,
    spawn_json TEXT NOT NULL,
    matrix_json TEXT NOT NULL,
    entities_json TEXT NOT NULL,
    boss_json TEXT NULL
);

-- 3. Banco de retos por facultad (opción múltiple y caza de bugs)
CREATE TABLE IF NOT EXISTS challenges (
    id TEXT PRIMARY KEY,
    zone_id TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('mcq', 'bughunt')),
    prompt TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    correct_answer INTEGER NOT NULL,
    explanation TEXT NOT NULL,
    FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE CASCADE
);

-- 4. Progreso de zonas por jugador (desbloqueos, completado, anti-duplicado de recompensa e interacciones NPC)
CREATE TABLE IF NOT EXISTS player_zones (
    player_id INTEGER NOT NULL,
    zone_id TEXT NOT NULL,
    unlocked INTEGER NOT NULL DEFAULT 0,
    completed INTEGER NOT NULL DEFAULT 0,
    reward_claimed INTEGER NOT NULL DEFAULT 0,
    npcs_talked_json TEXT NOT NULL DEFAULT '[]',
    PRIMARY KEY (player_id, zone_id),
    FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE,
    FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE CASCADE
);

-- 5. Sesiones de combate por turnos (estado autoritativo en servidor)
CREATE TABLE IF NOT EXISTS battles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    player_id INTEGER NOT NULL,
    zone_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'ongoing' CHECK (status IN ('ongoing', 'victory', 'defeat')),
    turn_number INTEGER NOT NULL DEFAULT 1,
    player_hp INTEGER NOT NULL,
    player_max_hp INTEGER NOT NULL,
    player_mp INTEGER NOT NULL,
    player_max_mp INTEGER NOT NULL,
    base_damage INTEGER NOT NULL DEFAULT 20,
    crit_damage INTEGER NOT NULL DEFAULT 40,
    mp_regen INTEGER NOT NULL DEFAULT 10,
    shield_active INTEGER NOT NULL DEFAULT 0,
    infinite_loop INTEGER NOT NULL DEFAULT 0,
    debugger_ready INTEGER NOT NULL DEFAULT 0,
    streak INTEGER NOT NULL DEFAULT 0,
    boss_hp INTEGER NOT NULL,
    boss_max_hp INTEGER NOT NULL,
    boss_intent_json TEXT NOT NULL,
    pending_challenge_id TEXT NULL,
    used_challenges_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE,
    FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE CASCADE,
    FOREIGN KEY (pending_challenge_id) REFERENCES challenges(id) ON DELETE SET NULL
);

-- 6. Registro histórico de turnos e intentos de combate (RF02)
CREATE TABLE IF NOT EXISTS combat_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    battle_id INTEGER NOT NULL,
    player_id INTEGER NOT NULL,
    challenge_id TEXT NULL,
    action TEXT NOT NULL,
    submitted_answer INTEGER NULL,
    is_correct INTEGER NULL,
    damage_dealt INTEGER NOT NULL DEFAULT 0,
    damage_taken INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (battle_id) REFERENCES battles(id) ON DELETE CASCADE,
    FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE,
    FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE SET NULL
);

-- 7. Catálogo de mejoras / habilidades pasivas (RF05, RF06)
CREATE TABLE IF NOT EXISTS upgrades (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    cost INTEGER NOT NULL,
    effect_json TEXT NOT NULL
);

-- 8. Mejoras adquiridas y equipadas por jugador (RF05, RF06)
CREATE TABLE IF NOT EXISTS player_upgrades (
    player_id INTEGER NOT NULL,
    upgrade_id TEXT NOT NULL,
    equipped INTEGER NOT NULL DEFAULT 1,
    purchased_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (player_id, upgrade_id),
    FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE,
    FOREIGN KEY (upgrade_id) REFERENCES upgrades(id) ON DELETE CASCADE
);
