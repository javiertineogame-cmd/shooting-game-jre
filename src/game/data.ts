import { Difficulty, DifficultyConfig, EnemyKind, TacticalScenario, UpgradeDef } from './types';

export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 720;

export const ARENA_BOUNDS = {
  minX: 256,
  maxX: 1024,
  minY: 146,
  maxY: 574,
  centerX: 640,
  centerY: 360,
  chamfer: 58,
  beaconRadius: 34,
} as const;

export const GATE_SPAWNS = [
  { id: 'north', x: 640, y: 122, dirX: 0, dirY: 1 },
  { id: 'south', x: 640, y: 598, dirX: 0, dirY: -1 },
  { id: 'west', x: 222, y: 360, dirX: 1, dirY: 0 },
  { id: 'east', x: 1058, y: 360, dirX: -1, dirY: 0 },
] as const;

// Recessed flagstones, corners and wall alcoves where hidden solar secrets spawn
export const SECRET_SPOTS = [
  { x: 312, y: 196 },
  { x: 968, y: 196 },
  { x: 312, y: 524 },
  { x: 968, y: 524 },
  { x: 430, y: 178 },
  { x: 850, y: 178 },
  { x: 430, y: 542 },
  { x: 850, y: 542 },
  { x: 292, y: 280 },
  { x: 988, y: 280 },
  { x: 292, y: 440 },
  { x: 988, y: 440 },
] as const;

export const ENEMY_SCORE_BASE: Record<EnemyKind, number> = {
  scarab: 25,
  shield: 65,
  gunner: 50,
  boss: 300,
};

export const SECRET_BASE_POINTS = 150;
export const CORRECT_CHOICE_POINTS = 120;

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  calm: {
    id: 'calm',
    label: 'Tranquilo',
    description: 'Oleadas pausadas para explorar el patio y hallar secretos.',
    enemyHpMult: 0.78,
    enemySpeedMult: 0.85,
    enemyDamageMult: 0.7,
    spawnRateMult: 0.82,
    scoreMult: 0.9,
  },
  classic: {
    id: 'classic',
    label: 'Clásico',
    description: 'Ritmo equilibrado entre defensa táctica y reflejos.',
    enemyHpMult: 1,
    enemySpeedMult: 1,
    enemyDamageMult: 1,
    spawnRateMult: 1,
    scoreMult: 1,
  },
  intense: {
    id: 'intense',
    label: 'Intenso',
    description: 'Mayor presión en las cuatro puertas y puntuación mejorada.',
    enemyHpMult: 1.24,
    enemySpeedMult: 1.14,
    enemyDamageMult: 1.25,
    spawnRateMult: 1.25,
    scoreMult: 1.25,
  },
};

export const UPGRADE_POOL: UpgradeDef[] = [
  {
    id: 'fire_rate',
    title: 'Cadencia templada',
    description: 'Reduce el tiempo entre disparos solares.',
    statLabel: '+22% cadencia',
    accent: 'solar',
  },
  {
    id: 'multishot',
    title: 'Haz en abanico',
    description: 'Suma un proyectil extra en cada ráfaga.',
    statLabel: '+1 proyectil',
    accent: 'solar',
  },
  {
    id: 'damage',
    title: 'Núcleo ardiente',
    description: 'Aumenta el daño por impacto contra blindados y jefes.',
    statLabel: '+30% daño',
    accent: 'solar',
  },
  {
    id: 'pierce',
    title: 'Lanza penetrante',
    description: 'Tus disparos atraviesan un enemigo adicional.',
    statLabel: '+1 perforación',
    accent: 'ivory',
  },
  {
    id: 'mobility',
    title: 'Grebas ligeras',
    description: 'Más velocidad de paso y recarga de impulso más corta.',
    statLabel: '+15% agilidad',
    accent: 'ivory',
  },
  {
    id: 'beacon_armor',
    title: 'Sello del Faro',
    description: 'Repara el cristal central y refuerza tu propia coraza.',
    statLabel: '+35% integridad',
    accent: 'sage',
  },
  {
    id: 'pulse_charge',
    title: 'Resonancia áurea',
    description: 'Cada baja recarga mucho antes tu Pulso Solar.',
    statLabel: '+35% recarga',
    accent: 'solar',
  },
  {
    id: 'solar_magnet',
    title: 'Ojo de ámbar',
    description: 'Revela los secretos con mayor brillo y amplio alcance de recogida.',
    statLabel: '+alcance secreto',
    accent: 'sage',
  },
];

export const TACTICAL_SCENARIOS: TacticalScenario[] = [
  {
    id: 'gate_flank',
    title: 'Asedio en dos puertas',
    situation:
      'Los exploradores avistan una oleada rápida de escarabajos desde el norte y el sur a la vez. ¿Qué maniobra protege mejor el Faro?',
    options: [
      {
        id: 'center_orbit',
        label: 'Orbitar cerca del Faro',
        effectHint: 'Controla ambos accesos en línea recta.',
      },
      {
        id: 'rush_north',
        label: 'Bloquear solo la puerta norte',
        effectHint: 'Deja libre el flanco sur.',
      },
      {
        id: 'corner_hide',
        label: 'Resguardarse en la esquina oeste',
        effectHint: 'Cede el centro del patio.',
      },
    ],
    correctId: 'center_orbit',
    correctFeedback: 'Correcto: mantenerte en el anillo interior te permite interceptar ambas puertas sin perder visión del Faro.',
    wrongFeedback: 'Si abandonas un flanco o el centro, los escarabajos alcanzarán el Faro sin oposición.',
  },
  {
    id: 'iron_shields',
    title: 'Avance acorazado',
    situation:
      'Una formación de Corazas marcha despacio con escudo frontal reforzado. ¿Cuál es la respuesta más eficaz?',
    options: [
      {
        id: 'wait_close',
        label: 'Esperar junto al cristal',
        effectHint: 'Reduce el tiempo para derribarlas.',
      },
      {
        id: 'flank_dash',
        label: 'Desplazarte en diagonal para flanquear',
        effectHint: 'Golpea su lado descubierto.',
      },
      {
        id: 'stand_still',
        label: 'Disparar quieto al centro',
        effectHint: 'El escudo absorbe gran parte del impacto.',
      },
    ],
    correctId: 'flank_dash',
    correctFeedback: 'Correcto: el impulso lateral evita sus escudos y te deja espacio para derribarlas antes de que lleguen.',
    wrongFeedback: 'Atacar de frente o quedarse quieto multiplica la resistencia de las Corazas.',
  },
  {
    id: 'gunner_volley',
    title: 'Fuego cruzado',
    situation:
      'Dos Artilleros fijan su línea punteada sobre tu posición mientras avanza el resto de la oleada. ¿Cómo procedes?',
    options: [
      {
        id: 'absorb_hit',
        label: 'Aguantar el disparo sin moverse',
        effectHint: 'Sacrifica salud del artillero.',
      },
      {
        id: 'chase_corner',
        label: 'Cruzar directo en línea recta hacia ellos',
        effectHint: 'Chocas con el proyectil en vuelo.',
      },
      {
        id: 'sidestep_pulse',
        label: 'Esquivar de lado y priorizar al artillero',
        effectHint: 'Rompe la línea de tiro y limpia el patio.',
      },
    ],
    correctId: 'sidestep_pulse',
    correctFeedback: 'Correcto: un paso lateral anula el disparo telegrafiado y eliminar a los Artilleros detiene el fuego cruzado.',
    wrongFeedback: 'Recibir daño o avanzar en línea recta facilita que los orbes carmesí impacten.',
  },
  {
    id: 'secret_glint',
    title: 'Destello en la muralla',
    situation:
      'En las losas cercanas a las antorchas aparece un tenue brillo ámbar durante la oleada. ¿Qué indica esa señal?',
    options: [
      {
        id: 'decorative',
        label: 'Solo es iluminación del muro',
        effectHint: 'Conviene ignorarla siempre.',
      },
      {
        id: 'hidden_relic',
        label: 'Un secreto oculto del Bastión',
        effectHint: 'Al recogerlo o dispararle otorga puntos extra.',
      },
      {
        id: 'trap_floor',
        label: 'Una trampa que destruye el Faro',
        effectHint: 'Resta integridad al cristal.',
      },
    ],
    correctId: 'hidden_relic',
    correctFeedback: 'Correcto: las runas brillantes ocultan reliquias solares que suman +150 puntos y restauran ligeramente el Faro.',
    wrongFeedback: 'Ese destello es una reliquia secreta lista para darte una gran bonificación de puntuación.',
  },
  {
    id: 'pulse_timing',
    title: 'Momento del Pulso Solar',
    situation:
      'Tu barra de Pulso Solar está al 100% y el patio aún está despejado, pero la alarma anuncia un enjambre cercano. ¿Cuándo lo liberas?',
    options: [
      {
        id: 'empty_now',
        label: 'Activarlo ahora sin enemigos cerca',
        effectHint: 'La onda se pierde en piedra vacía.',
      },
      {
        id: 'wait_surround',
        label: 'Reservarlo para cuando rodeen el Faro',
        effectHint: 'Empuja amenazas y borra proyectiles.',
      },
      {
        id: 'never_use',
        label: 'No usarlo en toda la partida',
        effectHint: 'Desaprovecha la defensa de área.',
      },
    ],
    correctId: 'wait_surround',
    correctFeedback: 'Correcto: reservar el Pulso Solar para el instante de mayor presión maximiza el despeje y protege el Faro.',
    wrongFeedback: 'El Pulso Solar brilla cuando empuja a varios enemigos y disipa orbes enemigos en plena oleada.',
  },
  {
    id: 'boss_colossus',
    title: 'Sombra del Coloso',
    situation:
      'El patio tiembla: un Coloso se acerca disparando barridos en espiral. ¿Qué prioridad asegura la victoria?',
    options: [
      {
        id: 'keep_distance',
        label: 'Mantener distancia media y leer sus pausas',
        effectHint: 'Ofrece margen para esquivar cada anillo.',
      },
      {
        id: 'melee_range',
        label: 'Pegarse al Coloso para disparar más cerca',
        effectHint: 'Impide esquivar su anillo de orbes.',
      },
      {
        id: 'stop_firing',
        label: 'Esconderse tras el cristal central',
        effectHint: 'El Coloso acaba dañando el Faro.',
      },
    ],
    correctId: 'keep_distance',
    correctFeedback: 'Correcto: conservar distancia media te da espacio entre los orbes del Coloso mientras sostienes fuego constante.',
    wrongFeedback: 'Pegarte al jefe o dejar que avance libremente hacia el Faro reduce tus opciones de esquiva.',
  },
];

export function pickRandomUpgrades(count = 3): UpgradeDef[] {
  const pool = [...UPGRADE_POOL];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

export function pickScenarioForWave(wave: number, usedIds: Set<string>): TacticalScenario {
  // Prioritize matching iconic scenarios on early waves, then cycle unused
  const preferredOrder = ['secret_glint', 'gate_flank', 'iron_shields', 'boss_colossus', 'gunner_volley', 'pulse_timing'];
  const preferredId = preferredOrder[(wave - 1) % preferredOrder.length];
  const preferred = TACTICAL_SCENARIOS.find((s) => s.id === preferredId && !usedIds.has(s.id));
  if (preferred) return preferred;

  const remaining = TACTICAL_SCENARIOS.filter((s) => !usedIds.has(s.id));
  if (remaining.length > 0) {
    return remaining[Math.floor(Math.random() * remaining.length)];
  }
  return TACTICAL_SCENARIOS[(wave - 1) % TACTICAL_SCENARIOS.length];
}
