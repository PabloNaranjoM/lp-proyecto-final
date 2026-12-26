PRAGMA foreign_keys = ON;

-- =========================================================================
-- 1. ZONAS DEL CAMPUS ESPOL (HUB + 3 FACULTADES DEL MVP)
-- =========================================================================
INSERT OR REPLACE INTO zones (
    id, name, short_name, theme, topic, description, objective,
    order_index, next_zone_id, reward_xp, reward_coins,
    spawn_json, matrix_json, entities_json, boss_json
) VALUES
(
    'lago',
    'El Lago ESPOL',
    'El Lago',
    'lago',
    'Hub Central de Bienvenida',
    'El corazón verde de la ESPOL. Desde aquí puedes planificar tu recorrido hacia las facultades.',
    'Habla con la Mentora Poly o camina hacia la puerta dorada inferior para abrir el Mapa del Campus.',
    0,
    NULL,
    0,
    0,
    '{"x":5,"y":6}',
    '[[1,1,1,1,1,1,1,1,1,1,1,1],[1,2,1,1,1,1,1,1,1,1,2,1],[1,2,1,1,1,1,1,1,1,1,2,1],[1,2,1,1,1,1,1,1,1,1,2,1],[1,2,0,0,0,0,0,0,0,0,2,1],[1,2,0,2,0,0,0,0,2,0,2,1],[1,2,0,0,0,0,0,0,0,0,2,1],[1,1,1,1,1,3,3,1,1,1,1,1]]',
    '[{"id":"npc_lago_guide","type":"npc","name":"Mentora Poly","role":"Guía de Bienvenida","sprite":"npc_lago","x":6,"y":4,"dialogues":["¡Bienvenido a ESPOL Quest! Soy la Mentora Poly y te guiaré en tu camino por Fundamentos de Programación.","Tu misión es superar en orden las 3 facultades: primero FCNM (Variables y Condicionales), luego FIMCP (Lazos for/while) y finalmente FIEC (Listas, Funciones y Depuración).","Pisa la puerta dorada al sur o usa el botón \"Mapa\" arriba para viajar a FCNM y desafiar a tu primer jefe."]}]',
    NULL
),
(
    'fcnm',
    'FCNM — Ciencias Naturales y Matemáticas',
    'FCNM',
    'fcnm',
    'Variables, Tipos y Condicionales',
    'Laboratorio de lógica base. Aquí dominarás variables, tipos de datos y estructuras if/elif/else.',
    'Pide una pista al Ayudante Gauss y vence al Dr. Var-Null al fondo de la sala.',
    1,
    'fimcp',
    120,
    75,
    '{"x":5,"y":6}',
    '[[1,1,1,1,1,1,1,1,1,1,1,1],[1,0,0,0,2,2,2,2,0,0,0,1],[1,0,1,0,2,2,2,2,0,1,0,1],[1,0,0,0,0,2,2,0,0,0,0,1],[1,0,1,1,0,2,2,0,1,1,0,1],[1,0,0,0,0,2,2,0,0,0,0,1],[1,0,0,0,0,0,0,0,0,0,0,1],[1,1,1,1,1,3,3,1,1,1,1,1]]',
    '[{"id":"npc_fcnm_guide","type":"npc","name":"Ayudante Gauss","role":"Guía FCNM","sprite":"npc_fcnm","x":3,"y":5,"dialogues":["¡Hola colega! En FCNM recuerda siempre la diferencia entre \"=\" (asignar) y \"==\" (comparar).","Además, en Python 3 la división \"/\" siempre devuelve un float y todo bloque if/elif/else termina con dos puntos \":\" seguido de indentación.","¡Usa Sobrecarga (Caza de Bugs) si detectas un error de sintaxis para infligir daño crítico!"]},{"id":"boss_fcnm_entity","type":"boss","name":"Dr. Var-Null","role":"Jefe FCNM","sprite":"boss_fcnm","x":5,"y":2,"dialogues":["¡Alto ahí, estudiante! Soy el Dr. Var-Null. Nadie pasa de FCNM sin dominar variables y condicionales.","Demuestra que tus sentencias if no colapsan ante un TypeError. ¡Prepárate para el combate!"]}]',
    '{"id":"boss_fcnm","name":"Dr. Var-Null","sprite":"boss_fcnm","maxHp":120,"attackName":"SyntaxError","baseDamage":16}'
),
(
    'fimcp',
    'FIMCP — Mecánica y Ciencias de la Producción',
    'FIMCP',
    'fimcp',
    'Lazos for y while',
    'Taller de automatización e iteración. Controla los ciclos for y while sin caer en bucles infinitos.',
    'Consulta al Ing. Torque y derrota al Autómata Kronos-Loop para desbloquear FIEC.',
    2,
    'fiec',
    160,
    95,
    '{"x":5,"y":6}',
    '[[1,1,1,1,1,1,1,1,1,1,1,1],[1,0,0,2,2,2,2,2,2,0,0,1],[1,0,1,0,0,2,2,0,0,1,0,1],[1,0,1,0,0,2,2,0,0,1,0,1],[1,0,0,0,1,2,2,1,0,0,0,1],[1,0,0,0,0,2,2,0,0,0,0,1],[1,0,0,0,0,0,0,0,0,0,0,1],[1,1,1,1,1,3,3,1,1,1,1,1]]',
    '[{"id":"npc_fimcp_guide","type":"npc","name":"Ing. Torque","role":"Guía FIMCP","sprite":"npc_fimcp","x":8,"y":5,"dialogues":["¡Bienvenido al laboratorio FIMCP! Aquí todo gira en ciclos precisos.","Recuerda: range(a, b) excluye el valor b, \"break\" rompe el bucle inmediatamente, y en un \"while\" SIEMPRE debes actualizar tu variable de control.","Si Kronos-Loop te aplica \"Bucle Infinito\", usa la habilidad Debugger para limpiarlo y evitar daño por turno."]},{"id":"boss_fimcp_entity","type":"boss","name":"Kronos-Loop","role":"Jefe FIMCP","sprite":"boss_fimcp","x":6,"y":2,"dialogues":["BZZT... INICIANDO CICLO WHILE TRUE... Soy el Autómata Kronos-Loop.","Si tu lógica de iteración falla, quedarás atrapado por toda la eternidad. ¡Iniciando secuencia de combate!"]}]',
    '{"id":"boss_fimcp","name":"Kronos-Loop","sprite":"boss_fimcp","maxHp":150,"attackName":"OverflowError","baseDamage":20}'
),
(
    'fiec',
    'FIEC — Electricidad y Computación',
    'FIEC',
    'fiec',
    'Listas, Funciones y Depuración',
    'Núcleo computacional de la ESPOL. El reto final sobre estructuras de datos, funciones y debugging.',
    'Escucha a Dev Ada y neutraliza al jefe final Hydra-Bug Core.',
    3,
    NULL,
    220,
    130,
    '{"x":5,"y":6}',
    '[[1,1,1,1,1,1,1,1,1,1,1,1],[1,0,2,2,0,2,2,0,2,2,0,1],[1,0,1,0,0,2,2,0,0,1,0,1],[1,0,0,0,1,2,2,1,0,0,0,1],[1,0,1,0,0,2,2,0,0,1,0,1],[1,0,0,0,0,2,2,0,0,0,0,1],[1,2,0,0,0,0,0,0,0,0,2,1],[1,1,1,1,1,3,3,1,1,1,1,1]]',
    '[{"id":"npc_fiec_guide","type":"npc","name":"Dev Ada","role":"Guía FIEC","sprite":"npc_fiec","x":3,"y":5,"dialogues":["¡Llegaste a FIEC! El jefe final Hydra-Bug Core domina listas, funciones y errores sutiles.","Tips clave: las listas usan índices desde 0 hasta len(L)-1 (y -1 para el último elemento). Además, una función sin \"return\" devuelve None.","Administra bien tu MP entre Escudo Try-Except y Sobrecarga. ¡Tú puedes graduarte hoy!"]},{"id":"boss_fiec_entity","type":"boss","name":"Hydra-Bug Core","role":"Jefe Final FIEC","sprite":"boss_fiec","x":6,"y":2,"dialogues":["01001000... Soy Hydra-Bug Core, el guardián definitivo de los servidores de FIEC.","Muéstrame si eres digno de aprobar Fundamentos de Programación. ¡Que comience la depuración final!"]}]',
    '{"id":"boss_fiec","name":"Hydra-Bug Core","sprite":"boss_fiec","maxHp":180,"attackName":"RuntimeCrash","baseDamage":24}'
);

-- =========================================================================
-- 2. BANCO DE RETOS PYTHON (4 MCQ + 3 CAZA DE BUGS POR FACULTAD)
-- =========================================================================
INSERT OR REPLACE INTO challenges (
    id, zone_id, type, prompt, payload_json, correct_answer, explanation
) VALUES
-- FCNM: Opción Múltiple
(
    'fcnm_m1', 'fcnm', 'mcq',
    '¿Cuál es el tipo de dato que devuelve la expresión type(10 / 2) en Python 3?',
    '["<class ''int''>","<class ''float''>","<class ''str''>","<class ''bool''>"]',
    1,
    'En Python 3, el operador "/" siempre realiza división decimal y retorna un float (5.0).'
),
(
    'fcnm_m2', 'fcnm', 'mcq',
    'Si nota = 65, ¿qué imprime este bloque?' || char(10) || 'if nota >= 80: print("A")' || char(10) || 'elif nota >= 60: print("B")' || char(10) || 'else: print("C")',
    '["A","B","C","A y B"]',
    1,
    'Como 65 >= 80 es falso, se evalúa elif nota >= 60, que es verdadero e imprime "B".'
),
(
    'fcnm_m3', 'fcnm', 'mcq',
    '¿Qué operador lógico devuelve True ÚNICAMENTE si ambas condiciones son verdaderas?',
    '["or","not","and","!="]',
    2,
    'El operador "and" exige que ambos operandos booleanos sean True para retornar True.'
),
(
    'fcnm_m4', 'fcnm', 'mcq',
    '¿Qué sucede al ejecutar edad = input("Edad: ") y luego intentar calcular edad + 1?',
    '["Suma 1 correctamente","Lanza TypeError porque input() devuelve str","Retorna None automáticamente","Convierte edad a float"]',
    1,
    'input() siempre devuelve una cadena (str). Debes convertirla primero con int(edad).'
),
-- FCNM: Caza de Bugs
(
    'fcnm_b1', 'fcnm', 'bughunt',
    'CAZA DE BUGS: Haz clic en la línea de Python que contiene el error:',
    '["nota = int(input(\"Ingresa tu nota: \"))","if nota = 60:","    print(\"Aprobaste justo en el límite\")","else:","    print(\"Nota distinta de 60\")"]',
    1,
    'En la línea 2 se usó "=" (asignación) en lugar de "==" (comparación). Debe ser: if nota == 60:'
),
(
    'fcnm_b2', 'fcnm', 'bughunt',
    'CAZA DE BUGS: Haz clic en la línea con el error de sintaxis:',
    '["temperatura = 32","if temperatura > 30","    print(\"Hace calor en Guayaquil\")","else:","    print(\"Clima agradable\")"]',
    1,
    'En la línea 2 faltan los dos puntos ":" al final de la condición if temperatura > 30:'
),
(
    'fcnm_b3', 'fcnm', 'bughunt',
    'CAZA DE BUGS: Haz clic en la línea que provoca un IndentationError:',
    '["creditos = 15","if creditos >= 12:","print(\"Estudiante a tiempo completo\")","else:","    print(\"Tiempo parcial\")"]',
    2,
    'En la línea 3 falta la indentación (sangría) dentro del bloque if. Python exige sangría coherente.'
),

-- FIMCP: Opción Múltiple
(
    'fimcp_m1', 'fimcp', 'mcq',
    '¿Qué secuencia de números genera range(1, 5) en Python?',
    '["1, 2, 3, 4, 5","0, 1, 2, 3, 4","1, 2, 3, 4","2, 3, 4, 5"]',
    2,
    'range(inicio, fin) incluye el inicio (1) pero excluye el fin (5), generando 1, 2, 3 y 4.'
),
(
    'fimcp_m2', 'fimcp', 'mcq',
    '¿Qué sentencia detiene inmediatamente un bucle for o while antes de terminar?',
    '["continue","pass","break","stop"]',
    2,
    '"break" sale inmediatamente del bucle. En cambio, "continue" salta solo a la siguiente iteración.'
),
(
    'fimcp_m3', 'fimcp', 'mcq',
    '¿Cuántas iteraciones ejecuta: for i in range(0, 10, 2): print(i)?',
    '["4 veces","5 veces","6 veces","10 veces"]',
    1,
    'Con paso 2 genera los valores 0, 2, 4, 6 y 8; en total exactamente 5 iteraciones.'
),
(
    'fimcp_m4', 'fimcp', 'mcq',
    '¿Qué ocurre si en un ciclo "while contador < 5:" olvidas actualizar la variable contador?',
    '["El ciclo se detiene a los 5 segundos","Se produce un bucle infinito","Python incrementa contador automáticamente","Lanza un IndexError"]',
    1,
    'Si la condición nunca pasa a ser False, el programa queda atrapado en un bucle infinito.'
),
-- FIMCP: Caza de Bugs
(
    'fimcp_b1', 'fimcp', 'bughunt',
    'CAZA DE BUGS: Haz clic en la línea que causa un bucle infinito:',
    '["contador = 1","while contador <= 3:","    print(\"Ciclo:\", contador)","    contador -= 1","print(\"Proceso terminado\")"]',
    3,
    'En la línea 4 se decrementa (contador -= 1) en vez de incrementar (contador += 1), por lo que nunca supera 3.'
),
(
    'fimcp_b2', 'fimcp', 'bughunt',
    'CAZA DE BUGS: Este código debe sumar del 1 al 5. Clic en la línea errónea:',
    '["suma = 0","for i in range(1, 6):","    suma = i","print(\"Suma total:\", suma)"]',
    2,
    'En la línea 3 se sobrescribe suma = i en cada vuelta en lugar de acumular con suma += i.'
),
(
    'fimcp_b3', 'fimcp', 'bughunt',
    'CAZA DE BUGS: Encuentra el error de sintaxis en el lazo for:',
    '["piezas = 5","for i in range(piezas)","    print(\"Revisando pieza\", i + 1)","print(\"Inspección completa\")"]',
    1,
    'En la línea 2 faltan los dos puntos ":" al final del encabezado for i in range(piezas):'
),

-- FIEC: Opción Múltiple
(
    'fiec_m1', 'fiec', 'mcq',
    'Dada la lista datos = [10, 20, 30, 40], ¿qué devuelve datos[-1]?',
    '["10","Error de índice","40","30"]',
    2,
    'Los índices negativos recorren desde el final; datos[-1] siempre accede al último elemento (40).'
),
(
    'fiec_m2', 'fiec', 'mcq',
    '¿Qué valor retorna una función en Python si no tiene sentencia return?',
    '["0","False","None","\"\""]',
    2,
    'Toda función sin return explícito retorna automáticamente el objeto especial None.'
),
(
    'fiec_m3', 'fiec', 'mcq',
    '¿Qué método agrega un nuevo elemento al final de una lista L?',
    '["L.add(x)","L.append(x)","L.push(x)","L.insert_end(x)"]',
    1,
    'El método lista.append(x) agrega un elemento al final de la lista en Python.'
),
(
    'fiec_m4', 'fiec', 'mcq',
    '¿Qué excepción lanza Python al acceder a lista[5] en una lista de 3 elementos?',
    '["KeyError","ValueError","IndexError","NameError"]',
    2,
    'Una lista de 3 elementos solo tiene índices 0, 1 y 2. Acceder a 5 produce IndexError.'
),
-- FIEC: Caza de Bugs
(
    'fiec_b1', 'fiec', 'bughunt',
    'CAZA DE BUGS: La función debe devolver el área para sumarle 10. Clic en el error:',
    '["def calcular_area(base, altura):","    area = base * altura","    print(area)","resultado = calcular_area(4, 5) + 10"]',
    2,
    'En la línea 3 usa print(area) en lugar de return area, por lo que devuelve None y falla la suma.'
),
(
    'fiec_b2', 'fiec', 'bughunt',
    'CAZA DE BUGS: Haz clic en la línea que provocará un IndexError:',
    '["notas = [80, 90, 75]","for i in range(4):","    print(notas[i])","print(\"Fin del reporte\")"]',
    1,
    'notas tiene 3 elementos (índices 0..2). range(4) intenta leer notas[3]; debe ser range(len(notas)).'
),
(
    'fiec_b3', 'fiec', 'bughunt',
    'CAZA DE BUGS: Encuentra la línea que genera un NameError al depurar:',
    '["def saludar(nombre):","    mensaje = \"Hola \" + nombre","    return mensajee","print(saludar(\"ESPOL\"))"]',
    2,
    'En la línea 3 hay un error tipográfico ("mensajee" en lugar de "mensaje"), causando NameError.'
);

-- =========================================================================
-- 3. CATÁLOGO DE MEJORAS / HABILIDADES PASIVAS
-- =========================================================================
INSERT OR REPLACE INTO upgrades (id, name, description, cost, effect_json) VALUES
('upg_hp',   'Café del Comedor',     '+15 HP Máximo permanente en todos los combates.',              60, '{"maxHp":15}'),
('upg_atk',  'Teclado Mecánico',     '+5 Daño Base en Ataque Básico y Sobrecarga.',                  75, '{"bonusDamage":5}'),
('upg_mp',   'Compilador Turbo',     '+10 MP Máximo y +3 MP extra al final de cada turno.',          70, '{"maxMp":10,"bonusMpRegen":3}'),
('upg_crit', 'Apuntes de Ayudantía', '+8 Daño extra en golpes Críticos de Caza de Bugs.',            90, '{"bonusCrit":8}');

-- =========================================================================
-- 4. ESTUDIANTES DE REFERENCIA PARA EL RANKING INICIAL
-- =========================================================================
INSERT OR IGNORE INTO players (alias, xp, coins, current_zone_id, answered_count, correct_count, battles_won) VALUES
('AnaPython_FIEC',   530, 185, 'fiec',  25, 23, 3),
('CarlosLoop_FIMCP', 310, 140, 'fiec',  25, 21, 2),
('MateoVars_FCNM',   140,  75, 'fimcp', 23, 18, 1),
('SofiaDebug_ESPOL',  20,  60, 'fcnm',  10,  7, 0);

-- Progreso de zonas para los estudiantes de referencia
INSERT OR IGNORE INTO player_zones (player_id, zone_id, unlocked, completed, reward_claimed, npcs_talked_json)
SELECT id, 'lago',  1, 0, 0, '[]' FROM players WHERE alias = 'AnaPython_FIEC';
INSERT OR IGNORE INTO player_zones (player_id, zone_id, unlocked, completed, reward_claimed, npcs_talked_json)
SELECT id, 'fcnm',  1, 1, 1, '["npc_fcnm_guide"]' FROM players WHERE alias = 'AnaPython_FIEC';
INSERT OR IGNORE INTO player_zones (player_id, zone_id, unlocked, completed, reward_claimed, npcs_talked_json)
SELECT id, 'fimcp', 1, 1, 1, '["npc_fimcp_guide"]' FROM players WHERE alias = 'AnaPython_FIEC';
INSERT OR IGNORE INTO player_zones (player_id, zone_id, unlocked, completed, reward_claimed, npcs_talked_json)
SELECT id, 'fiec',  1, 1, 1, '["npc_fiec_guide"]' FROM players WHERE alias = 'AnaPython_FIEC';

INSERT OR IGNORE INTO player_zones (player_id, zone_id, unlocked, completed, reward_claimed, npcs_talked_json)
SELECT id, 'lago',  1, 0, 0, '["npc_lago_guide"]' FROM players WHERE alias = 'CarlosLoop_FIMCP';
INSERT OR IGNORE INTO player_zones (player_id, zone_id, unlocked, completed, reward_claimed, npcs_talked_json)
SELECT id, 'fcnm',  1, 1, 1, '["npc_fcnm_guide"]' FROM players WHERE alias = 'CarlosLoop_FIMCP';
INSERT OR IGNORE INTO player_zones (player_id, zone_id, unlocked, completed, reward_claimed, npcs_talked_json)
SELECT id, 'fimcp', 1, 1, 1, '["npc_fimcp_guide"]' FROM players WHERE alias = 'CarlosLoop_FIMCP';
INSERT OR IGNORE INTO player_zones (player_id, zone_id, unlocked, completed, reward_claimed, npcs_talked_json)
SELECT id, 'fiec',  1, 0, 0, '[]' FROM players WHERE alias = 'CarlosLoop_FIMCP';

INSERT OR IGNORE INTO player_zones (player_id, zone_id, unlocked, completed, reward_claimed, npcs_talked_json)
SELECT id, 'lago',  1, 0, 0, '["npc_lago_guide"]' FROM players WHERE alias = 'MateoVars_FCNM';
INSERT OR IGNORE INTO player_zones (player_id, zone_id, unlocked, completed, reward_claimed, npcs_talked_json)
SELECT id, 'fcnm',  1, 1, 1, '["npc_fcnm_guide"]' FROM players WHERE alias = 'MateoVars_FCNM';
INSERT OR IGNORE INTO player_zones (player_id, zone_id, unlocked, completed, reward_claimed, npcs_talked_json)
SELECT id, 'fimcp', 1, 0, 0, '[]' FROM players WHERE alias = 'MateoVars_FCNM';
INSERT OR IGNORE INTO player_zones (player_id, zone_id, unlocked, completed, reward_claimed, npcs_talked_json)
SELECT id, 'fiec',  0, 0, 0, '[]' FROM players WHERE alias = 'MateoVars_FCNM';

INSERT OR IGNORE INTO player_zones (player_id, zone_id, unlocked, completed, reward_claimed, npcs_talked_json)
SELECT id, 'lago',  1, 0, 0, '["npc_lago_guide"]' FROM players WHERE alias = 'SofiaDebug_ESPOL';
INSERT OR IGNORE INTO player_zones (player_id, zone_id, unlocked, completed, reward_claimed, npcs_talked_json)
SELECT id, 'fcnm',  1, 0, 0, '["npc_fcnm_guide"]' FROM players WHERE alias = 'SofiaDebug_ESPOL';
INSERT OR IGNORE INTO player_zones (player_id, zone_id, unlocked, completed, reward_claimed, npcs_talked_json)
SELECT id, 'fimcp', 0, 0, 0, '[]' FROM players WHERE alias = 'SofiaDebug_ESPOL';
INSERT OR IGNORE INTO player_zones (player_id, zone_id, unlocked, completed, reward_claimed, npcs_talked_json)
SELECT id, 'fiec',  0, 0, 0, '[]' FROM players WHERE alias = 'SofiaDebug_ESPOL';
