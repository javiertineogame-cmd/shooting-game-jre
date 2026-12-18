export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'ROUND_SUMMARY'
  | 'GAME_OVER';

export type Difficulty = 'calm' | 'classic' | 'intense';

export type EnemyKind = 'scarab' | 'shield' | 'gunner' | 'boss';

export type UpgradeId =
  | 'fire_rate'
  | 'multishot'
  | 'damage'
  | 'pierce'
  | 'mobility'
  | 'beacon_armor'
  | 'pulse_charge'
  | 'solar_magnet';

export interface UpgradeDef {
  id: UpgradeId;
  title: string;
  description: string;
  statLabel: string;
  accent: 'solar' | 'sage' | 'ivory';
}

export interface TacticalOption {
  id: string;
  label: string;
  effectHint: string;
}

export interface TacticalScenario {
  id: string;
  title: string;
  situation: string;
  options: [TacticalOption, TacticalOption, TacticalOption];
  correctId: string;
  correctFeedback: string;
  wrongFeedback: string;
}

export interface ScoreBreakdown {
  total: number;
  enemyPoints: number;
  secretPoints: number;
  choicePoints: number;
  enemiesDefeated: number;
  secretsFound: number;
  correctChoices: number;
  totalChoices: number;
  maxCombo: number;
}

export interface RecentScoreEvent {
  id: number;
  label: string;
  points: number;
  kind: 'enemy' | 'secret' | 'choice';
}

export interface HudSnapshot {
  state: GameState;
  difficulty: Difficulty;
  wave: number;
  waveKills: number;
  waveTarget: number;
  playerHp: number;
  playerMaxHp: number;
  beaconHp: number;
  beaconMaxHp: number;
  pulseCharge: number; // 0 to 100
  dashCooldownRatio: number; // 0 ready, 1 cooling
  combo: number;
  comboTimerRatio: number; // 0 to 1
  activeSecretsInArena: number;
  bossHp: number;
  bossMaxHp: number;
  bossName: string;
  scores: ScoreBreakdown;
  recentEvent: RecentScoreEvent | null;
  muted: boolean;
  isNewRecord: boolean;
  summaryUpgrades: UpgradeDef[];
  summaryScenario: TacticalScenario | null;
  choiceResolved: boolean;
  choiceWasCorrect: boolean | null;
  selectedChoiceId: string | null;
  elapsedSeconds: number;
  lossReason: 'beacon' | 'player' | null;
  godMode: boolean;
}

export interface PersistentStats {
  bestScore: number;
  bestWave: number;
  totalEnemies: number;
  totalSecrets: number;
  totalCorrectChoices: number;
  gamesPlayed: number;
}

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  description: string;
  enemyHpMult: number;
  enemySpeedMult: number;
  enemyDamageMult: number;
  spawnRateMult: number;
  scoreMult: number;
}
