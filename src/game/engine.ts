import { soundEngine } from './audio';
import {
  ARENA_BOUNDS,
  CORRECT_CHOICE_POINTS,
  DIFFICULTY_CONFIGS,
  ENEMY_SCORE_BASE,
  GATE_SPAWNS,
  SECRET_BASE_POINTS,
  SECRET_SPOTS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  pickRandomUpgrades,
  pickScenarioForWave,
} from './data';
import { saveRunStats } from './storage';
import {
  Difficulty,
  EnemyKind,
  GameState,
  HudSnapshot,
  RecentScoreEvent,
  ScoreBreakdown,
  TacticalScenario,
  UpgradeDef,
  UpgradeId,
} from './types';

interface PlayerEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  fireRate: number; // shots per sec
  fireTimer: number;
  damage: number;
  projectilesPerShot: number;
  pierce: number;
  pulseGainMult: number;
  secretRadius: number;
  dashTimer: number;
  dashCooldown: number;
  dashCooldownMax: number;
  dashDirX: number;
  dashDirY: number;
  invulnTimer: number;
  recoil: number;
  pulseCharge: number; // 0..100
  hitFlash: number;
}

interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  hitFlash: number;
  attackTimer: number;
  telegraphTimer: number;
  telegraphAngle: number;
  phase: number;
  spinOffset: number;
  bossPattern: number;
}

interface ProjectileEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  fromPlayer: boolean;
  life: number;
  pierceLeft: number;
  hitIds: Set<number>;
}

interface ParticleEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  drag: number;
}

interface RingWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
  lineWidth: number;
}

interface SecretRelic {
  id: number;
  x: number;
  y: number;
  hp: number;
  radius: number;
  shimmerPhase: number;
  life: number;
  revealed: boolean;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

interface SpawnTelegraph {
  gateIndex: number;
  kind: EnemyKind;
  timer: number;
  maxTimer: number;
}

interface DashTrail {
  x: number;
  y: number;
  angle: number;
  life: number;
  maxLife: number;
}

const ARENA_BG_PATH = '/src/assets/images/arena_courtyard_bg_1797620239564.jpg';

export class BastionEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTime = 0;
  private hudSyncTimer = 0;
  private entityIdCounter = 1;
  private eventIdCounter = 1;

  private bgImage: HTMLImageElement;
  private bgReady = false;
  private prefersReducedMotion = false;

  private state: GameState = 'TITLE_MENU';
  private difficulty: Difficulty = 'classic';
  private wave = 1;
  private waveKills = 0;
  private waveTarget = 8;
  private spawnsRemaining = 0;
  private spawnTimer = 0;
  private elapsedSeconds = 0;
  private globalTime = 0;
  private hitStopTimer = 0;
  private shakeIntensity = 0;
  private waveBannerTimer = 0;
  private secretSpawnTimer = 5;
  private secretsSpawnedThisWave = 0;

  private beaconHp = 120;
  private beaconMaxHp = 120;
  private beaconHitFlash = 0;

  private combo = 1;
  private comboTimer = 0;
  private readonly comboDuration = 3.2;

  private scores: ScoreBreakdown = this.createEmptyScores();
  private recentEvent: RecentScoreEvent | null = null;
  private recentEventTimer = 0;
  private isNewRecord = false;
  private lossReason: 'beacon' | 'player' | null = null;
  private godMode = false;

  private summaryUpgrades: UpgradeDef[] = [];
  private summaryScenario: TacticalScenario | null = null;
  private usedScenarioIds = new Set<string>();
  private choiceResolved = false;
  private choiceWasCorrect: boolean | null = null;
  private selectedChoiceId: string | null = null;

  private player: PlayerEntity = this.createInitialPlayer();
  private enemies: EnemyEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private particles: ParticleEntity[] = [];
  private rings: RingWave[] = [];
  private secrets: SecretRelic[] = [];
  private floats: FloatingText[] = [];
  private telegraphs: SpawnTelegraph[] = [];
  private dashTrails: DashTrail[] = [];

  // Input state
  private keys = new Set<string>();
  private pointerWorldX: number = ARENA_BOUNDS.centerX + 120;
  private pointerWorldY: number = ARENA_BOUNDS.centerY;
  private pointerDown = false;
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchAutoFire = false;

  // Viewport transform cache
  private scale = 1;
  private offsetX = 0;
  private offsetY = 0;

  // Bound listeners
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerDown: (e: PointerEvent) => void;
  private boundPointerUp: () => void;
  private boundContextMenu: (e: MouseEvent) => void;
  private boundResize: () => void;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.onHudUpdate = onHudUpdate;

    if (typeof window !== 'undefined' && window.matchMedia) {
      this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    this.bgImage = new Image();
    this.bgImage.onload = () => {
      this.bgReady = true;
    };
    this.bgImage.src = ARENA_BG_PATH;

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundPointerMove = this.handlePointerMove.bind(this);
    this.boundPointerDown = this.handlePointerDown.bind(this);
    this.boundPointerUp = this.handlePointerUp.bind(this);
    this.boundContextMenu = (e: MouseEvent) => {
      if (this.state === 'PLAYING') {
        e.preventDefault();
        this.triggerPulse();
      }
    };
    this.boundResize = this.resize.bind(this);

    window.addEventListener('keydown', this.boundKeyDown, { passive: false });
    window.addEventListener('keyup', this.boundKeyUp);
    this.canvas.addEventListener('pointermove', this.boundPointerMove);
    this.canvas.addEventListener('pointerdown', this.boundPointerDown);
    window.addEventListener('pointerup', this.boundPointerUp);
    this.canvas.addEventListener('contextmenu', this.boundContextMenu);
    window.addEventListener('resize', this.boundResize);

    this.resize();
    this.emitHud();
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    this.canvas.removeEventListener('pointermove', this.boundPointerMove);
    this.canvas.removeEventListener('pointerdown', this.boundPointerDown);
    window.removeEventListener('pointerup', this.boundPointerUp);
    this.canvas.removeEventListener('contextmenu', this.boundContextMenu);
    window.removeEventListener('resize', this.boundResize);
  }

  public resize(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const width = Math.max(320, parent.clientWidth);
    const height = Math.max(240, parent.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(width * dpr);
    this.canvas.height = Math.floor(height * dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;

    // Fit 1280x720 cleanly with cover-safe padding so the entire courtyard stays visible
    const scaleX = width / WORLD_WIDTH;
    const scaleY = height / WORLD_HEIGHT;
    this.scale = Math.min(scaleX, scaleY);
    this.offsetX = (width - WORLD_WIDTH * this.scale) * 0.5;
    this.offsetY = (height - WORLD_HEIGHT * this.scale) * 0.5;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private createEmptyScores(): ScoreBreakdown {
    return {
      total: 0,
      enemyPoints: 0,
      secretPoints: 0,
      choicePoints: 0,
      enemiesDefeated: 0,
      secretsFound: 0,
      correctChoices: 0,
      totalChoices: 0,
      maxCombo: 1,
    };
  }

  private createInitialPlayer(): PlayerEntity {
    return {
      x: ARENA_BOUNDS.centerX,
      y: ARENA_BOUNDS.centerY + 108,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      radius: 17,
      hp: 100,
      maxHp: 100,
      speed: 255,
      fireRate: 5.2,
      fireTimer: 0,
      damage: 24,
      projectilesPerShot: 1,
      pierce: 0,
      pulseGainMult: 1,
      secretRadius: 48,
      dashTimer: 0,
      dashCooldown: 0,
      dashCooldownMax: 1.45,
      dashDirX: 0,
      dashDirY: -1,
      invulnTimer: 0,
      recoil: 0,
      pulseCharge: 40,
      hitFlash: 0,
    };
  }

  public setDifficulty(difficulty: Difficulty): void {
    this.difficulty = difficulty;
    this.emitHud();
  }

  public toggleMute(): void {
    soundEngine.setMuted(!soundEngine.isMuted());
    this.emitHud();
  }

  public startNewGame(difficulty?: Difficulty): void {
    soundEngine.unlock();
    if (difficulty) {
      this.difficulty = difficulty;
    }
    this.state = 'PLAYING';
    this.wave = 1;
    this.elapsedSeconds = 0;
    this.scores = this.createEmptyScores();
    this.recentEvent = null;
    this.recentEventTimer = 0;
    this.isNewRecord = false;
    this.lossReason = null;
    this.combo = 1;
    this.comboTimer = 0;
    this.beaconMaxHp = 120;
    this.beaconHp = 120;
    this.beaconHitFlash = 0;
    this.usedScenarioIds.clear();
    this.summaryUpgrades = [];
    this.summaryScenario = null;
    this.choiceResolved = false;
    this.choiceWasCorrect = null;
    this.selectedChoiceId = null;

    this.player = this.createInitialPlayer();
    this.enemies = [];
    this.projectiles = [];
    this.particles = [];
    this.rings = [];
    this.secrets = [];
    this.floats = [];
    this.telegraphs = [];
    this.dashTrails = [];

    this.keys.clear();
    this.pointerDown = false;
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchAutoFire = false;

    this.beginWave(1);
    this.emitHud();
  }

  public returnToTitle(): void {
    this.state = 'TITLE_MENU';
    this.keys.clear();
    this.pointerDown = false;
    this.touchAutoFire = false;
    this.emitHud();
  }

  public togglePause(): void {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.keys.clear();
      this.pointerDown = false;
      this.emitHud();
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.lastTime = performance.now();
      this.emitHud();
    }
  }

  public setTouchMove(dx: number, dy: number, firing: boolean): void {
    this.touchMoveX = dx;
    this.touchMoveY = dy;
    this.touchAutoFire = firing;
  }

  public triggerDash(): void {
    if (this.state !== 'PLAYING') return;
    if (this.player.dashCooldown > 0 || this.player.dashTimer > 0) return;
    soundEngine.unlock();
    const { mx, my } = this.getMoveVector();
    let dx = mx;
    let dy = my;
    if (Math.hypot(dx, dy) < 0.1) {
      dx = Math.cos(this.player.angle);
      dy = Math.sin(this.player.angle);
    } else {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    }
    this.player.dashDirX = dx;
    this.player.dashDirY = dy;
    this.player.dashTimer = 0.16;
    this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.24);
    this.player.dashCooldown = this.player.dashCooldownMax;
    soundEngine.dash();
    for (let i = 0; i < 8; i++) {
      this.spawnParticle(
        this.player.x,
        this.player.y,
        -dx * (60 + Math.random() * 90) + (Math.random() - 0.5) * 60,
        -dy * (60 + Math.random() * 90) + (Math.random() - 0.5) * 60,
        3 + Math.random() * 3,
        '#fbbf24',
        0.32
      );
    }
  }

  public triggerPulse(): void {
    if (this.state !== 'PLAYING') return;
    if (this.player.pulseCharge < 100) return;
    soundEngine.unlock();
    this.player.pulseCharge = 0;
    soundEngine.pulse();
    this.addShake(8);

    const pulseRadius = 250;
    this.rings.push({
      x: this.player.x,
      y: this.player.y,
      radius: 22,
      maxRadius: pulseRadius,
      color: '#fbbf24',
      life: 0.42,
      maxLife: 0.42,
      lineWidth: 6,
    });
    this.rings.push({
      x: this.player.x,
      y: this.player.y,
      radius: 10,
      maxRadius: pulseRadius * 0.72,
      color: '#f4efe6',
      life: 0.34,
      maxLife: 0.34,
      lineWidth: 3,
    });

    // Clear nearby enemy projectiles
    this.projectiles = this.projectiles.filter((p) => {
      if (p.fromPlayer) return true;
      const dist = Math.hypot(p.x - this.player.x, p.y - this.player.y);
      if (dist <= pulseRadius) {
        this.spawnParticle(p.x, p.y, (Math.random() - 0.5) * 90, (Math.random() - 0.5) * 90, 3.5, '#fbbf24', 0.25);
        return false;
      }
      return true;
    });

    // Push & damage enemies
    const enemiesCopy = [...this.enemies];
    for (const enemy of enemiesCopy) {
      const dx = enemy.x - this.player.x;
      const dy = enemy.y - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= pulseRadius) {
        const nx = dist > 0.01 ? dx / dist : 1;
        const ny = dist > 0.01 ? dy / dist : 0;
        const push = enemy.kind === 'boss' ? 42 : 115;
        enemy.x += nx * push;
        enemy.y += ny * push;
        this.clampToArena(enemy, enemy.radius);
        this.damageEnemy(enemy, 38 + this.wave * 6, true);
      }
    }

    // Also reveal/collect nearby secrets!
    for (const secret of [...this.secrets]) {
      const dist = Math.hypot(secret.x - this.player.x, secret.y - this.player.y);
      if (dist <= pulseRadius) {
        this.collectSecret(secret);
      }
    }

    this.emitHud();
  }

  public submitTacticalChoice(optionId: string): void {
    if (this.state !== 'ROUND_SUMMARY' || this.choiceResolved || !this.summaryScenario) return;
    soundEngine.unlock();
    this.choiceResolved = true;
    this.selectedChoiceId = optionId;
    this.scores.totalChoices += 1;

    const isCorrect = optionId === this.summaryScenario.correctId;
    this.choiceWasCorrect = isCorrect;

    if (isCorrect) {
      this.scores.correctChoices += 1;
      const mult = DIFFICULTY_CONFIGS[this.difficulty].scoreMult;
      const pts = Math.round(CORRECT_CHOICE_POINTS * mult);
      this.addScore('choice', pts, 'Decisión acertada');
      this.player.pulseCharge = Math.min(100, this.player.pulseCharge + 20);
      this.beaconHp = Math.min(this.beaconMaxHp, this.beaconHp + 10);
      soundEngine.choiceCorrect();
    } else {
      soundEngine.choiceWrong();
    }
    this.emitHud();
  }

  public selectUpgradeAndContinue(upgradeId: UpgradeId): void {
    if (this.state !== 'ROUND_SUMMARY') return;
    soundEngine.unlock();
    switch (upgradeId) {
      case 'fire_rate':
        this.player.fireRate *= 1.22;
        break;
      case 'multishot':
        this.player.projectilesPerShot = Math.min(5, this.player.projectilesPerShot + 1);
        break;
      case 'damage':
        this.player.damage = Math.round(this.player.damage * 1.3);
        break;
      case 'pierce':
        this.player.pierce += 1;
        break;
      case 'mobility':
        this.player.speed = Math.min(390, this.player.speed * 1.15);
        this.player.dashCooldownMax = Math.max(0.65, this.player.dashCooldownMax * 0.84);
        break;
      case 'beacon_armor':
        this.beaconMaxHp += 24;
        this.beaconHp = Math.min(this.beaconMaxHp, this.beaconHp + Math.round(this.beaconMaxHp * 0.35));
        this.player.maxHp += 15;
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 35);
        break;
      case 'pulse_charge':
        this.player.pulseGainMult *= 1.35;
        this.player.pulseCharge = Math.min(100, this.player.pulseCharge + 25);
        break;
      case 'solar_magnet':
        this.player.secretRadius += 36;
        break;
    }

    this.wave += 1;
    this.state = 'PLAYING';
    this.beginWave(this.wave);
    this.lastTime = performance.now();
    this.emitHud();
  }

  public adminAddScore(kind: 'enemy' | 'secret' | 'choice', points: number): void {
    soundEngine.unlock();
    const label =
      kind === 'secret'
        ? 'Secreto (Admin)'
        : kind === 'choice'
          ? 'Decisión (Admin)'
          : 'Enemigo (Admin)';
    if (kind === 'secret') {
      this.scores.secretsFound += 1;
      soundEngine.secretFound();
    } else if (kind === 'choice') {
      this.scores.correctChoices += 1;
      this.scores.totalChoices += 1;
      soundEngine.choiceCorrect();
    } else {
      this.scores.enemiesDefeated += 1;
    }
    this.addScore(kind, points, label);
    this.emitHud();
  }

  public adminResetScore(): void {
    this.scores = this.createEmptyScores();
    this.combo = 1;
    this.comboTimer = 0;
    this.recentEvent = null;
    this.recentEventTimer = 0;
    this.emitHud();
  }

  public adminHealAll(): void {
    soundEngine.unlock();
    this.player.hp = this.player.maxHp;
    this.beaconHp = this.beaconMaxHp;
    this.floats.push({
      x: ARENA_BOUNDS.centerX,
      y: ARENA_BOUNDS.centerY - 52,
      vy: -28,
      text: 'Salud y Faro restaurados',
      color: '#34d399',
      life: 1.3,
      maxLife: 1.3,
      size: 16,
    });
    this.emitHud();
  }

  public adminFillPulse(): void {
    soundEngine.unlock();
    this.player.pulseCharge = 100;
    this.emitHud();
  }

  public adminToggleGodMode(): void {
    this.godMode = !this.godMode;
    this.emitHud();
  }

  public adminSpawnEnemy(kind: EnemyKind): void {
    if (this.state !== 'PLAYING' && this.state !== 'PAUSED') return;
    soundEngine.unlock();
    const gateIndex = kind === 'boss' ? 0 : Math.floor(Math.random() * GATE_SPAWNS.length);
    this.spawnEnemy(kind, gateIndex);
    this.emitHud();
  }

  public adminSpawnSecret(): void {
    if (this.state !== 'PLAYING' && this.state !== 'PAUSED') return;
    soundEngine.unlock();
    // Allow admin to force spawn even if 2 already exist (cap at 5)
    if (this.secrets.length >= 5) return;
    const candidates = SECRET_SPOTS.filter(
      (spot) => !this.secrets.some((s) => Math.hypot(s.x - spot.x, s.y - spot.y) < 36)
    );
    const spot =
      candidates.length > 0
        ? candidates[Math.floor(Math.random() * candidates.length)]
        : SECRET_SPOTS[Math.floor(Math.random() * SECRET_SPOTS.length)];
    this.secrets.push({
      id: this.entityIdCounter++,
      x: spot.x,
      y: spot.y,
      hp: 1,
      radius: 14,
      shimmerPhase: Math.random() * Math.PI * 2,
      life: 32,
      revealed: false,
    });
    this.emitHud();
  }

  public adminClearEnemies(): void {
    this.enemies = [];
    this.telegraphs = [];
    this.projectiles = this.projectiles.filter((p) => p.fromPlayer);
    this.emitHud();
  }

  public adminSkipWave(): void {
    if (this.state === 'TITLE_MENU' || this.state === 'GAME_OVER') return;
    soundEngine.unlock();
    this.enemies = [];
    this.telegraphs = [];
    this.projectiles = [];
    this.wave += 1;
    this.state = 'PLAYING';
    this.beginWave(this.wave);
    this.lastTime = performance.now();
    this.emitHud();
  }

  public adminJumpToBossWave(): void {
    if (this.state === 'TITLE_MENU' || this.state === 'GAME_OVER') return;
    soundEngine.unlock();
    this.enemies = [];
    this.telegraphs = [];
    this.projectiles = [];
    const nextBoss = Math.ceil((this.wave + 0.1) / 3) * 3;
    this.wave = Math.max(3, nextBoss);
    this.state = 'PLAYING';
    this.beginWave(this.wave);
    this.lastTime = performance.now();
    this.emitHud();
  }

  private beginWave(waveNum: number): void {
    const isBossWave = waveNum % 3 === 0;
    const baseCount = 6 + waveNum * 3;
    this.waveTarget = isBossWave ? baseCount + 1 : baseCount;
    this.waveKills = 0;
    this.spawnsRemaining = this.waveTarget;
    this.spawnTimer = 0.7;
    this.waveBannerTimer = 2.0;
    this.secretsSpawnedThisWave = 0;
    this.secretSpawnTimer = 2.8;

    // Immediately place 1 subtle secret relic each wave so attentive players can spot it
    this.spawnSecretRelic();

    if (isBossWave) {
      // Queue boss telegraph at north gate after a beat
      this.spawnsRemaining -= 1;
      this.telegraphs.push({
        gateIndex: 0,
        kind: 'boss',
        timer: 1.8,
        maxTimer: 1.8,
      });
    }

    this.floats.push({
      x: ARENA_BOUNDS.centerX,
      y: ARENA_BOUNDS.centerY - 72,
      vy: -24,
      text: isBossWave ? `Oleada ${waveNum} · Coloso` : `Oleada ${waveNum}`,
      color: '#fbbf24',
      life: 1.8,
      maxLife: 1.8,
      size: 24,
    });
  }

  private spawnSecretRelic(): void {
    if (this.secrets.length >= 2) return;
    // Pick a spot away from the player
    const candidates = SECRET_SPOTS.filter((spot) => {
      const distPlayer = Math.hypot(spot.x - this.player.x, spot.y - this.player.y);
      const occupied = this.secrets.some((s) => Math.hypot(s.x - spot.x, s.y - spot.y) < 36);
      return distPlayer > 110 && !occupied;
    });
    const spot =
      candidates.length > 0
        ? candidates[Math.floor(Math.random() * candidates.length)]
        : SECRET_SPOTS[Math.floor(Math.random() * SECRET_SPOTS.length)];

    this.secrets.push({
      id: this.entityIdCounter++,
      x: spot.x,
      y: spot.y,
      hp: 1,
      radius: 14,
      shimmerPhase: Math.random() * Math.PI * 2,
      life: 24,
      revealed: false,
    });
    this.secretsSpawnedThisWave += 1;
  }

  private addScore(kind: 'enemy' | 'secret' | 'choice', points: number, label: string): void {
    const clean = Math.max(0, Math.round(points));
    this.scores.total += clean;
    if (kind === 'enemy') {
      this.scores.enemyPoints += clean;
    } else if (kind === 'secret') {
      this.scores.secretPoints += clean;
    } else {
      this.scores.choicePoints += clean;
    }
    this.recentEvent = {
      id: this.eventIdCounter++,
      label,
      points: clean,
      kind,
    };
    this.recentEventTimer = kind === 'enemy' ? 1.4 : 2.6;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.state === 'PLAYING' || this.state === 'PAUSED') {
        this.togglePause();
        return;
      }
    }

    if (this.state === 'ROUND_SUMMARY') {
      if (!this.choiceResolved && this.summaryScenario) {
        if (code === 'Digit1') this.submitTacticalChoice(this.summaryScenario.options[0].id);
        if (code === 'Digit2') this.submitTacticalChoice(this.summaryScenario.options[1].id);
        if (code === 'Digit3') this.submitTacticalChoice(this.summaryScenario.options[2].id);
      } else if (this.choiceResolved) {
        if (code === 'Digit1' && this.summaryUpgrades[0]) this.selectUpgradeAndContinue(this.summaryUpgrades[0].id);
        if (code === 'Digit2' && this.summaryUpgrades[1]) this.selectUpgradeAndContinue(this.summaryUpgrades[1].id);
        if (code === 'Digit3' && this.summaryUpgrades[2]) this.selectUpgradeAndContinue(this.summaryUpgrades[2].id);
      }
      return;
    }

    this.keys.add(code);

    if (this.state === 'PLAYING') {
      if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
        this.triggerDash();
      } else if (code === 'KeyE' || code === 'KeyQ') {
        this.triggerPulse();
      }
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private updatePointerWorld(e: PointerEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    this.pointerWorldX = (localX - this.offsetX) / this.scale;
    this.pointerWorldY = (localY - this.offsetY) / this.scale;
  }

  private handlePointerMove(e: PointerEvent): void {
    this.updatePointerWorld(e);
  }

  private handlePointerDown(e: PointerEvent): void {
    if (this.state !== 'PLAYING') return;
    soundEngine.unlock();
    this.updatePointerWorld(e);
    if (e.button === 2) {
      this.triggerPulse();
      return;
    }
    this.pointerDown = true;
  }

  private handlePointerUp(): void {
    this.pointerDown = false;
  }

  private getMoveVector(): { mx: number; my: number } {
    let mx = this.touchMoveX;
    let my = this.touchMoveY;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;
    return { mx, my };
  }

  private addShake(amount: number): void {
    if (this.prefersReducedMotion) return;
    this.shakeIntensity = Math.min(14, Math.max(this.shakeIntensity, amount));
  }

  private loop(now: number): void {
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    this.globalTime += dt;
    if (this.state === 'PLAYING') {
      if (this.hitStopTimer > 0) {
        this.hitStopTimer -= dt;
      } else {
        this.update(dt);
      }
    }

    this.render();
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  private update(dt: number): void {
    this.elapsedSeconds += dt;
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 28);
    this.beaconHitFlash = Math.max(0, this.beaconHitFlash - dt * 4);
    this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dt);

    if (this.recentEventTimer > 0) {
      this.recentEventTimer -= dt;
      if (this.recentEventTimer <= 0) {
        this.recentEvent = null;
      }
    }

    // Combo decay
    if (this.combo > 1) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 1;
        this.comboTimer = 0;
      }
    }

    this.updatePlayer(dt);
    this.updateSpawning(dt);
    this.updateSecrets(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateEffects(dt);

    // Check wave completion
    if (
      this.waveKills >= this.waveTarget &&
      this.enemies.length === 0 &&
      this.telegraphs.length === 0 &&
      this.spawnsRemaining <= 0
    ) {
      soundEngine.waveClear();
      this.projectiles = [];
      this.summaryUpgrades = pickRandomUpgrades(3);
      const scenario = pickScenarioForWave(this.wave, this.usedScenarioIds);
      this.usedScenarioIds.add(scenario.id);
      this.summaryScenario = scenario;
      this.choiceResolved = false;
      this.choiceWasCorrect = null;
      this.selectedChoiceId = null;
      this.state = 'ROUND_SUMMARY';
      this.emitHud();
      return;
    }

    this.hudSyncTimer -= dt;
    if (this.hudSyncTimer <= 0) {
      this.hudSyncTimer = 0.08;
      this.emitHud();
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.fireTimer = Math.max(0, p.fireTimer - dt);
    p.recoil = Math.max(0, p.recoil - dt * 18);
    p.hitFlash = Math.max(0, p.hitFlash - dt * 5);

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      const dashSpeed = 690;
      p.x += p.dashDirX * dashSpeed * dt;
      p.y += p.dashDirY * dashSpeed * dt;
      this.dashTrails.push({
        x: p.x,
        y: p.y,
        angle: p.angle,
        life: 0.2,
        maxLife: 0.2,
      });
    } else {
      const { mx, my } = this.getMoveVector();
      const mag = Math.hypot(mx, my);
      if (mag > 0.01) {
        const nx = mx / Math.max(1, mag);
        const ny = my / Math.max(1, mag);
        p.vx = nx * p.speed;
        p.vy = ny * p.speed;
      } else {
        p.vx *= Math.pow(0.001, dt);
        p.vy *= Math.pow(0.001, dt);
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    this.clampToArena(p, p.radius);

    // Keep player smoothly outside the beacon pedestal
    const dxB = p.x - ARENA_BOUNDS.centerX;
    const dyB = p.y - ARENA_BOUNDS.centerY;
    const distB = Math.hypot(dxB, dyB);
    const minDistB = ARENA_BOUNDS.beaconRadius + p.radius + 4;
    if (distB < minDistB) {
      const nx = distB > 0.01 ? dxB / distB : 0;
      const ny = distB > 0.01 ? dyB / distB : 1;
      p.x = ARENA_BOUNDS.centerX + nx * minDistB;
      p.y = ARENA_BOUNDS.centerY + ny * minDistB;
    }

    // Aim toward pointer, or nearest enemy when using touch auto-fire
    if (this.touchAutoFire && this.enemies.length > 0) {
      let nearest = this.enemies[0];
      let bestDist = Infinity;
      for (const en of this.enemies) {
        const d = Math.hypot(en.x - p.x, en.y - p.y);
        if (d < bestDist) {
          bestDist = d;
          nearest = en;
        }
      }
      p.angle = Math.atan2(nearest.y - p.y, nearest.x - p.x);
    } else {
      p.angle = Math.atan2(this.pointerWorldY - p.y, this.pointerWorldX - p.x);
    }

    // Shooting
    if ((this.pointerDown || this.touchAutoFire) && p.fireTimer <= 0) {
      p.fireTimer = 1 / p.fireRate;
      p.recoil = 5;
      soundEngine.shoot();

      const count = p.projectilesPerShot;
      const spreadTotal = Math.min(0.46, (count - 1) * 0.13);
      for (let i = 0; i < count; i++) {
        const offset = count === 1 ? 0 : -spreadTotal * 0.5 + (spreadTotal * i) / (count - 1);
        const shotAngle = p.angle + offset;
        const speed = 760;
        const muzzleX = p.x + Math.cos(p.angle) * 20;
        const muzzleY = p.y + Math.sin(p.angle) * 20;
        this.projectiles.push({
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(shotAngle) * speed,
          vy: Math.sin(shotAngle) * speed,
          radius: 5.5,
          damage: p.damage,
          fromPlayer: true,
          life: 1.25,
          pierceLeft: p.pierce,
          hitIds: new Set(),
        });
      }

      // Muzzle sparks
      const mx = p.x + Math.cos(p.angle) * 22;
      const my = p.y + Math.sin(p.angle) * 22;
      for (let i = 0; i < 3; i++) {
        const sa = p.angle + (Math.random() - 0.5) * 0.5;
        this.spawnParticle(mx, my, Math.cos(sa) * (90 + Math.random() * 80), Math.sin(sa) * (90 + Math.random() * 80), 2.8, '#fde68a', 0.14);
      }
    }
  }

  private updateSpawning(dt: number): void {
    // Advance active telegraphs
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const t = this.telegraphs[i];
      t.timer -= dt;
      if (t.timer <= 0) {
        this.spawnEnemy(t.kind, t.gateIndex);
        this.telegraphs.splice(i, 1);
      }
    }

    if (this.spawnsRemaining <= 0) return;

    const cfg = DIFFICULTY_CONFIGS[this.difficulty];
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const kind = this.chooseEnemyKind();
      const gateIndex = Math.floor(Math.random() * GATE_SPAWNS.length);
      this.telegraphs.push({
        gateIndex,
        kind,
        timer: 0.9,
        maxTimer: 0.9,
      });
      this.spawnsRemaining -= 1;

      const baseDelay = Math.max(0.46, 1.48 - this.wave * 0.085);
      this.spawnTimer = baseDelay / cfg.spawnRateMult;
    }
  }

  private chooseEnemyKind(): EnemyKind {
    const r = Math.random();
    if (this.wave === 1) {
      return r < 0.85 ? 'scarab' : 'gunner';
    }
    if (this.wave === 2) {
      if (r < 0.6) return 'scarab';
      if (r < 0.84) return 'gunner';
      return 'shield';
    }
    if (r < 0.48) return 'scarab';
    if (r < 0.74) return 'shield';
    return 'gunner';
  }

  private spawnEnemy(kind: EnemyKind, gateIndex: number): void {
    const gate = GATE_SPAWNS[gateIndex];
    const cfg = DIFFICULTY_CONFIGS[this.difficulty];
    const waveScale = 1 + (this.wave - 1) * 0.16;

    const jitter = (Math.random() - 0.5) * 32;
    const x = gate.x + (gate.dirY !== 0 ? jitter : 0);
    const y = gate.y + (gate.dirX !== 0 ? jitter : 0);

    let radius = 15;
    let hp = 42 * waveScale;
    let speed = 98 + this.wave * 4;
    let damage = 12;

    if (kind === 'shield') {
      radius = 20;
      hp = 115 * waveScale;
      speed = 62 + this.wave * 2.5;
      damage = 18;
    } else if (kind === 'gunner') {
      radius = 16;
      hp = 64 * waveScale;
      speed = 76 + this.wave * 2.5;
      damage = 12;
    } else if (kind === 'boss') {
      radius = 36;
      hp = (460 + this.wave * 115) * waveScale * 0.85;
      speed = 46;
      damage = 28;
    }

    hp = Math.round(hp * cfg.enemyHpMult);
    speed *= cfg.enemySpeedMult;
    damage = Math.round(damage * cfg.enemyDamageMult);

    this.enemies.push({
      id: this.entityIdCounter++,
      kind,
      x,
      y,
      vx: gate.dirX * 60,
      vy: gate.dirY * 60,
      angle: Math.atan2(ARENA_BOUNDS.centerY - y, ARENA_BOUNDS.centerX - x),
      radius,
      hp,
      maxHp: hp,
      speed,
      damage,
      hitFlash: 0,
      attackTimer: 1.5 + Math.random() * 1.1,
      telegraphTimer: 0,
      telegraphAngle: 0,
      phase: Math.random() * Math.PI * 2,
      spinOffset: 0,
      bossPattern: 0,
    });
  }

  private updateSecrets(dt: number): void {
    if (this.secretsSpawnedThisWave < 2 && this.secrets.length === 0) {
      this.secretSpawnTimer -= dt;
      if (this.secretSpawnTimer <= 0) {
        this.spawnSecretRelic();
        this.secretSpawnTimer = 11;
      }
    }

    for (let i = this.secrets.length - 1; i >= 0; i--) {
      const s = this.secrets[i];
      s.shimmerPhase += dt * 3.8;
      s.life -= dt;
      if (s.life <= 0) {
        this.secrets.splice(i, 1);
        continue;
      }
      const dist = Math.hypot(this.player.x - s.x, this.player.y - s.y);
      if (dist <= this.player.secretRadius) {
        this.collectSecret(s);
      }
    }
  }

  private collectSecret(secret: SecretRelic): void {
    const idx = this.secrets.findIndex((s) => s.id === secret.id);
    if (idx === -1) return;
    this.secrets.splice(idx, 1);

    const mult = DIFFICULTY_CONFIGS[this.difficulty].scoreMult;
    const pts = Math.round(SECRET_BASE_POINTS * mult);
    this.scores.secretsFound += 1;
    this.addScore('secret', pts, 'Secreto hallado');

    // Reward: small beacon heal + pulse boost
    this.beaconHp = Math.min(this.beaconMaxHp, this.beaconHp + 8);
    this.player.pulseCharge = Math.min(100, this.player.pulseCharge + 14);
    soundEngine.secretFound();

    this.rings.push({
      x: secret.x,
      y: secret.y,
      radius: 8,
      maxRadius: 72,
      color: '#fbbf24',
      life: 0.45,
      maxLife: 0.45,
      lineWidth: 3.5,
    });
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16 + Math.random() * 0.25;
      const spd = 70 + Math.random() * 110;
      this.spawnParticle(secret.x, secret.y, Math.cos(a) * spd, Math.sin(a) * spd, 4, '#fde68a', 0.55);
    }
    this.floats.push({
      x: secret.x,
      y: secret.y - 16,
      vy: -42,
      text: `¡Secreto! +${pts}`,
      color: '#fde68a',
      life: 1.4,
      maxLife: 1.4,
      size: 16,
    });
    this.emitHud();
  }

  private updateEnemies(dt: number): void {
    const p = this.player;
    const bx = ARENA_BOUNDS.centerX;
    const by = ARENA_BOUNDS.centerY;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.hitFlash = Math.max(0, e.hitFlash - dt * 5);
      e.phase += dt * 4;
      e.spinOffset += dt * (e.kind === 'boss' ? 1.1 : 0.4);

      const distToPlayer = Math.hypot(p.x - e.x, p.y - e.y);
      const distToBeacon = Math.hypot(bx - e.x, by - e.y);

      if (e.kind === 'gunner') {
        // Maintain medium distance from player and telegraph shots
        const desiredDist = 215;
        const targetAngle = Math.atan2(p.y - e.y, p.x - e.x);
        e.angle = targetAngle;

        if (e.telegraphTimer > 0) {
          e.telegraphTimer -= dt;
          e.vx *= 0.86;
          e.vy *= 0.86;
          if (e.telegraphTimer <= 0) {
            const shotSpeed = 285 + this.wave * 10;
            this.projectiles.push({
              x: e.x + Math.cos(e.telegraphAngle) * 18,
              y: e.y + Math.sin(e.telegraphAngle) * 18,
              vx: Math.cos(e.telegraphAngle) * shotSpeed,
              vy: Math.sin(e.telegraphAngle) * shotSpeed,
              radius: 7,
              damage: e.damage,
              fromPlayer: false,
              life: 3.4,
              pierceLeft: 0,
              hitIds: new Set(),
            });
            e.attackTimer = Math.max(1.5, 2.5 - this.wave * 0.08);
          }
        } else {
          let moveFactor = 0;
          if (distToPlayer > desiredDist + 30) moveFactor = 1;
          else if (distToPlayer < desiredDist - 40) moveFactor = -0.8;
          const strafe = Math.sin(e.phase * 0.45) * 0.7;
          e.vx = (Math.cos(targetAngle) * moveFactor - Math.sin(targetAngle) * strafe) * e.speed;
          e.vy = (Math.sin(targetAngle) * moveFactor + Math.cos(targetAngle) * strafe) * e.speed;

          e.attackTimer -= dt;
          if (e.attackTimer <= 0 && distToPlayer < 480) {
            e.telegraphTimer = 0.62;
            e.telegraphAngle = targetAngle;
          }
        }
      } else if (e.kind === 'boss') {
        const targetAngle = Math.atan2(by - e.y, bx - e.x);
        e.angle = Math.atan2(p.y - e.y, p.x - e.x);
        if (distToBeacon > 155) {
          e.vx = Math.cos(targetAngle) * e.speed;
          e.vy = Math.sin(targetAngle) * e.speed;
        } else {
          const orbitAngle = targetAngle + Math.PI / 2;
          e.vx = Math.cos(orbitAngle) * e.speed * 0.9;
          e.vy = Math.sin(orbitAngle) * e.speed * 0.9;
        }

        e.attackTimer -= dt;
        if (e.attackTimer <= 0) {
          e.bossPattern = (e.bossPattern + 1) % 2;
          const count = e.bossPattern === 0 ? 10 : 6;
          const baseA = e.bossPattern === 0 ? e.spinOffset : e.angle - 0.5;
          const spread = e.bossPattern === 0 ? Math.PI * 2 : 1.0;
          for (let k = 0; k < count; k++) {
            const ang = e.bossPattern === 0 ? baseA + (spread * k) / count : baseA + (spread * k) / (count - 1);
            this.projectiles.push({
              x: e.x + Math.cos(ang) * (e.radius + 4),
              y: e.y + Math.sin(ang) * (e.radius + 4),
              vx: Math.cos(ang) * 235,
              vy: Math.sin(ang) * 235,
              radius: 8,
              damage: Math.round(e.damage * 0.6),
              fromPlayer: false,
              life: 4,
              pierceLeft: 0,
              hitIds: new Set(),
            });
          }
          e.attackTimer = 2.1;
          this.addShake(4);
        }
      } else {
        // Scarab & Shield focus Beacon, switching to Player when very close
        const targetX = distToPlayer < 125 && e.kind === 'scarab' ? p.x : bx;
        const targetY = distToPlayer < 125 && e.kind === 'scarab' ? p.y : by;
        const ang = Math.atan2(targetY - e.y, targetX - e.x);
        e.angle = ang;
        e.vx = Math.cos(ang) * e.speed;
        e.vy = Math.sin(ang) * e.speed;
      }

      e.x += e.vx * dt;
      e.y += e.vy * dt;

      // Soft separation between enemies
      for (let j = i - 1; j >= 0; j--) {
        const other = this.enemies[j];
        const dx = e.x - other.x;
        const dy = e.y - other.y;
        const d = Math.hypot(dx, dy);
        const minSep = e.radius + other.radius + 2;
        if (d > 0.01 && d < minSep) {
          const push = (minSep - d) * 0.35;
          const nx = dx / d;
          const ny = dy / d;
          e.x += nx * push;
          e.y += ny * push;
          other.x -= nx * push;
          other.y -= ny * push;
        }
      }

      // Check collision with Beacon
      if (distToBeacon <= ARENA_BOUNDS.beaconRadius + e.radius) {
        this.damageBeacon(e.damage);
        if (e.kind !== 'boss') {
          const nx = (e.x - bx) / Math.max(1, distToBeacon);
          const ny = (e.y - by) / Math.max(1, distToBeacon);
          e.x = bx + nx * (ARENA_BOUNDS.beaconRadius + e.radius + 42);
          e.y = by + ny * (ARENA_BOUNDS.beaconRadius + e.radius + 42);
        }
      }

      // Check collision with Player
      if (distToPlayer <= p.radius + e.radius) {
        this.damagePlayer(e.damage);
        const nx = (e.x - p.x) / Math.max(1, distToPlayer);
        const ny = (e.y - p.y) / Math.max(1, distToPlayer);
        e.x += nx * 18;
        e.y += ny * 18;
      }
    }
  }

  private updateProjectiles(dt: number): void {
    const p = this.player;

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.life -= dt;

      if (
        proj.life <= 0 ||
        proj.x < ARENA_BOUNDS.minX - 40 ||
        proj.x > ARENA_BOUNDS.maxX + 40 ||
        proj.y < ARENA_BOUNDS.minY - 40 ||
        proj.y > ARENA_BOUNDS.maxY + 40
      ) {
        this.spawnParticle(proj.x, proj.y, -proj.vx * 0.08, -proj.vy * 0.08, 2.5, proj.fromPlayer ? '#fde68a' : '#fb7185', 0.16);
        this.projectiles.splice(i, 1);
        continue;
      }

      if (proj.fromPlayer) {
        // Player shot can also trigger secret relics!
        let hitSecret = false;
        for (const s of [...this.secrets]) {
          if (Math.hypot(proj.x - s.x, proj.y - s.y) <= s.radius + proj.radius + 6) {
            this.collectSecret(s);
            hitSecret = true;
            break;
          }
        }
        if (hitSecret) {
          this.projectiles.splice(i, 1);
          continue;
        }

        let removeProj = false;
        for (const e of [...this.enemies]) {
          if (proj.hitIds.has(e.id)) continue;
          const dist = Math.hypot(proj.x - e.x, proj.y - e.y);
          if (dist <= e.radius + proj.radius) {
            proj.hitIds.add(e.id);
            let dmg = proj.damage;
            let blockedFront = false;

            // Coraza frontal shield reduces damage from front unless hit from side/flank!
            if (e.kind === 'shield') {
              const incomingAngle = Math.atan2(proj.y - e.y, proj.x - e.x);
              let diff = incomingAngle - e.angle;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              if (Math.abs(diff) < 0.72) {
                dmg = Math.max(4, Math.round(dmg * 0.35));
                blockedFront = true;
              }
            }

            this.damageEnemy(e, dmg, false, blockedFront);
            this.spawnParticle(
              proj.x,
              proj.y,
              -proj.vx * 0.12 + (Math.random() - 0.5) * 90,
              -proj.vy * 0.12 + (Math.random() - 0.5) * 90,
              3,
              blockedFront ? '#cbd5e1' : '#fbbf24',
              0.22
            );

            if (proj.pierceLeft > 0) {
              proj.pierceLeft -= 1;
            } else {
              removeProj = true;
              break;
            }
          }
        }
        if (removeProj) {
          this.projectiles.splice(i, 1);
        }
      } else {
        // Enemy projectile hits player or beacon
        if (Math.hypot(proj.x - p.x, proj.y - p.y) <= p.radius + proj.radius) {
          this.damagePlayer(proj.damage);
          this.projectiles.splice(i, 1);
          continue;
        }
        if (
          Math.hypot(proj.x - ARENA_BOUNDS.centerX, proj.y - ARENA_BOUNDS.centerY) <=
          ARENA_BOUNDS.beaconRadius + proj.radius
        ) {
          this.damageBeacon(Math.round(proj.damage * 0.7));
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private damageEnemy(enemy: EnemyEntity, dmg: number, fromPulse = false, blockedFront = false): void {
    const idx = this.enemies.findIndex((e) => e.id === enemy.id);
    if (idx === -1) return;
    enemy.hp -= dmg;
    enemy.hitFlash = 1;

    if (blockedFront) {
      this.floats.push({
        x: enemy.x,
        y: enemy.y - enemy.radius - 6,
        vy: -34,
        text: 'Escudo',
        color: '#cbd5e1',
        life: 0.55,
        maxLife: 0.55,
        size: 11,
      });
    }

    if (enemy.hp <= 0) {
      this.enemies.splice(idx, 1);
      this.waveKills += 1;
      this.scores.enemiesDefeated += 1;

      // Update combo
      this.combo = Math.min(8, this.combo + (enemy.kind === 'boss' ? 2 : 1));
      this.comboTimer = this.comboDuration;
      if (this.combo > this.scores.maxCombo) {
        this.scores.maxCombo = this.combo;
      }

      const mult = DIFFICULTY_CONFIGS[this.difficulty].scoreMult;
      const basePts = ENEMY_SCORE_BASE[enemy.kind];
      const earned = Math.round(basePts * (1 + (this.combo - 1) * 0.25) * mult);
      const label =
        enemy.kind === 'boss'
          ? 'Coloso abatido'
          : enemy.kind === 'shield'
            ? 'Coraza abatida'
            : enemy.kind === 'gunner'
              ? 'Artillero abatido'
              : 'Escarabajo abatido';
      this.addScore('enemy', earned, label);

      // Recharge pulse
      const pulseGain = (enemy.kind === 'boss' ? 35 : enemy.kind === 'shield' ? 12 : 7) * this.player.pulseGainMult;
      this.player.pulseCharge = Math.min(100, this.player.pulseCharge + pulseGain);

      soundEngine.enemyDefeated(enemy.kind === 'boss' || enemy.kind === 'shield');
      this.hitStopTimer = enemy.kind === 'boss' ? 0.065 : enemy.kind === 'shield' ? 0.024 : 0;
      this.addShake(enemy.kind === 'boss' ? 11 : fromPulse ? 4 : 2.5);

      // Shatter burst
      const burstCount = enemy.kind === 'boss' ? 32 : enemy.kind === 'shield' ? 14 : 9;
      for (let i = 0; i < burstCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * (enemy.kind === 'boss' ? 210 : 120);
        this.spawnParticle(
          enemy.x,
          enemy.y,
          Math.cos(a) * spd,
          Math.sin(a) * spd,
          enemy.kind === 'boss' ? 5.5 : 3.5,
          i % 2 === 0 ? '#e11d48' : '#fbbf24',
          enemy.kind === 'boss' ? 0.72 : 0.4
        );
      }

      this.rings.push({
        x: enemy.x,
        y: enemy.y,
        radius: 6,
        maxRadius: enemy.kind === 'boss' ? 110 : 38,
        color: enemy.kind === 'boss' ? '#fbbf24' : '#fb7185',
        life: 0.34,
        maxLife: 0.34,
        lineWidth: enemy.kind === 'boss' ? 4 : 2,
      });

      this.floats.push({
        x: enemy.x,
        y: enemy.y - 10,
        vy: -38,
        text: `+${earned}`,
        color: enemy.kind === 'boss' ? '#fde68a' : '#f4efe6',
        life: 0.85,
        maxLife: 0.85,
        size: enemy.kind === 'boss' ? 20 : 13,
      });
    } else {
      soundEngine.hit();
    }
  }

  private damagePlayer(amount: number): void {
    if (this.godMode || this.player.invulnTimer > 0) return;
    this.player.hp = Math.max(0, this.player.hp - amount);
    this.player.invulnTimer = 0.65;
    this.player.hitFlash = 1;
    this.combo = 1;
    this.comboTimer = 0;
    this.addShake(6);
    soundEngine.playerHurt();

    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      this.spawnParticle(this.player.x, this.player.y, Math.cos(a) * 110, Math.sin(a) * 110, 3.5, '#fb7185', 0.36);
    }

    if (this.player.hp <= 0) {
      this.triggerGameOver('player');
    } else {
      this.emitHud();
    }
  }

  private damageBeacon(amount: number): void {
    if (this.state !== 'PLAYING' || this.godMode) return;
    this.beaconHp = Math.max(0, this.beaconHp - amount);
    this.beaconHitFlash = 1;
    this.addShake(7);
    soundEngine.beaconHurt();

    this.rings.push({
      x: ARENA_BOUNDS.centerX,
      y: ARENA_BOUNDS.centerY,
      radius: ARENA_BOUNDS.beaconRadius,
      maxRadius: ARENA_BOUNDS.beaconRadius + 58,
      color: '#e11d48',
      life: 0.35,
      maxLife: 0.35,
      lineWidth: 3.5,
    });

    if (this.beaconHp <= 0) {
      this.triggerGameOver('beacon');
    } else {
      this.emitHud();
    }
  }

  private triggerGameOver(reason: 'beacon' | 'player'): void {
    this.lossReason = reason;
    this.state = 'GAME_OVER';
    const { isNewRecord } = saveRunStats(this.scores, this.wave);
    this.isNewRecord = isNewRecord;
    soundEngine.gameOver();
    this.keys.clear();
    this.pointerDown = false;
    this.touchAutoFire = false;
    this.emitHud();
  }

  private clampToArena(entity: { x: number; y: number }, radius: number): void {
    entity.x = Math.max(ARENA_BOUNDS.minX + radius, Math.min(ARENA_BOUNDS.maxX - radius, entity.x));
    entity.y = Math.max(ARENA_BOUNDS.minY + radius, Math.min(ARENA_BOUNDS.maxY - radius, entity.y));
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    color: string,
    maxLife: number
  ): void {
    this.particles.push({ x, y, vx, vy, size, color, life: maxLife, maxLife, drag: 0.92 });
  }

  private updateEffects(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= pt.drag;
      pt.vy *= pt.drag;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const rg = this.rings[i];
      rg.life -= dt;
      const t = 1 - Math.max(0, rg.life / rg.maxLife);
      rg.radius = rg.maxRadius * (1 - Math.pow(1 - t, 3));
      if (rg.life <= 0) this.rings.splice(i, 1);
    }

    for (let i = this.floats.length - 1; i >= 0; i--) {
      const fl = this.floats[i];
      fl.y += fl.vy * dt;
      fl.life -= dt;
      if (fl.life <= 0) this.floats.splice(i, 1);
    }

    for (let i = this.dashTrails.length - 1; i >= 0; i--) {
      const tr = this.dashTrails[i];
      tr.life -= dt;
      if (tr.life <= 0) this.dashTrails.splice(i, 1);
    }
  }

  private render(): void {
    const ctx = this.ctx;
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    ctx.fillStyle = '#0e1319';
    ctx.fillRect(0, 0, width, height);

    const shakeX = this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 2 : 0;
    const shakeY = this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 2 : 0;

    ctx.save();
    ctx.translate(this.offsetX + shakeX, this.offsetY + shakeY);
    ctx.scale(this.scale, this.scale);

    // 1. Painted stone courtyard background
    if (this.bgReady) {
      ctx.drawImage(this.bgImage, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    } else {
      this.drawFallbackArena(ctx);
    }

    // Subtle dark scrim so bright projectiles/entities pop effortlessly
    ctx.fillStyle = 'rgba(10, 14, 20, 0.22)';
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // 2. Dynamic warm lighting around central beacon
    const beaconGlow = ctx.createRadialGradient(
      ARENA_BOUNDS.centerX,
      ARENA_BOUNDS.centerY,
      12,
      ARENA_BOUNDS.centerX,
      ARENA_BOUNDS.centerY,
      200
    );
    const pulse = 0.22 + Math.sin(this.globalTime * 2.4) * 0.04;
    beaconGlow.addColorStop(0, `rgba(245, 158, 11, ${this.beaconHitFlash > 0 ? 0.35 : pulse})`);
    beaconGlow.addColorStop(0.55, 'rgba(245, 158, 11, 0.06)');
    beaconGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = beaconGlow;
    ctx.beginPath();
    ctx.arc(ARENA_BOUNDS.centerX, ARENA_BOUNDS.centerY, 200, 0, Math.PI * 2);
    ctx.fill();

    // 3. Spawn gate telegraphs
    this.drawTelegraphs(ctx);

    // 4. Hidden Solar Secrets (subtle shimmering runes)
    this.drawSecrets(ctx);

    // 5. Shockwave rings
    for (const rg of this.rings) {
      const alpha = Math.max(0, rg.life / rg.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = rg.lineWidth;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Central Cristal del Faro
    this.drawBeacon(ctx);

    // 7. Gunner aim telegraph lines
    for (const e of this.enemies) {
      if (e.kind === 'gunner' && e.telegraphTimer > 0) {
        ctx.save();
        ctx.strokeStyle = `rgba(225, 29, 72, ${0.4 + Math.sin(this.globalTime * 28) * 0.25})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(
          e.x + Math.cos(e.telegraphAngle) * 340,
          e.y + Math.sin(e.telegraphAngle) * 340
        );
        ctx.stroke();
        ctx.restore();
      }
    }

    // 8. Dash afterimages
    for (const tr of this.dashTrails) {
      ctx.save();
      ctx.translate(tr.x, tr.y);
      ctx.rotate(tr.angle);
      ctx.globalAlpha = (tr.life / tr.maxLife) * 0.35;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 9. Enemies
    for (const e of this.enemies) {
      this.drawEnemy(ctx, e);
    }

    // 10. Player
    this.drawPlayer(ctx);

    // 11. Projectiles
    this.drawProjectiles(ctx);

    // 12. Particles
    for (const pt of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 13. Floating numeric scores / wave cues
    for (const fl of this.floats) {
      const alpha = Math.min(1, (fl.life / fl.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${fl.size}px "Bricolage Grotesque", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(14, 19, 25, 0.85)';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }

    // 14. Subtle aiming reticle during active play
    if (this.state === 'PLAYING' && !this.touchAutoFire) {
      this.drawReticle(ctx, this.pointerWorldX, this.pointerWorldY);
    }

    ctx.restore();
  }

  private drawFallbackArena(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#18202a';
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    ctx.fillStyle = '#24303d';
    ctx.fillRect(ARENA_BOUNDS.minX, ARENA_BOUNDS.minY, ARENA_BOUNDS.maxX - ARENA_BOUNDS.minX, ARENA_BOUNDS.maxY - ARENA_BOUNDS.minY);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ARENA_BOUNDS.centerX, ARENA_BOUNDS.centerY, 108, 0, Math.PI * 2);
    ctx.stroke();
  }

  private drawTelegraphs(ctx: CanvasRenderingContext2D): void {
    for (const t of this.telegraphs) {
      const gate = GATE_SPAWNS[t.gateIndex];
      const progress = 1 - t.timer / t.maxTimer;
      const pulse = 0.5 + 0.5 * Math.sin(this.globalTime * 18);
      const radius = t.kind === 'boss' ? 40 : 22;

      ctx.save();
      ctx.translate(gate.x, gate.y);
      ctx.strokeStyle = t.kind === 'boss' ? '#fbbf24' : '#e11d48';
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.4 + pulse * 0.45;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, radius * progress, 0, Math.PI * 2);
      ctx.fillStyle = t.kind === 'boss' ? 'rgba(245, 158, 11, 0.28)' : 'rgba(225, 29, 72, 0.28)';
      ctx.fill();
      ctx.restore();
    }
  }

  private drawSecrets(ctx: CanvasRenderingContext2D): void {
    for (const s of this.secrets) {
      const pulse = 0.5 + 0.5 * Math.sin(s.shimmerPhase);
      ctx.save();
      ctx.translate(s.x, s.y);

      // Soft warm glint halo
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 26 + pulse * 10);
      glow.addColorStop(0, `rgba(253, 230, 138, ${0.48 + pulse * 0.3})`);
      glow.addColorStop(0.55, 'rgba(245, 158, 11, 0.16)');
      glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 26 + pulse * 10, 0, Math.PI * 2);
      ctx.fill();

      // Rotating ancient diamond relic
      ctx.rotate(this.globalTime * 1.4);
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(9, 0);
      ctx.lineTo(0, 11);
      ctx.lineTo(-9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }

  private drawBeacon(ctx: CanvasRenderingContext2D): void {
    const cx = ARENA_BOUNDS.centerX;
    const cy = ARENA_BOUNDS.centerY;
    const ratio = Math.max(0, this.beaconHp / this.beaconMaxHp);

    ctx.save();
    ctx.translate(cx, cy);

    // Diegetic integrity ring around pedestal
    ctx.strokeStyle = 'rgba(14, 19, 25, 0.72)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, ARENA_BOUNDS.beaconRadius + 9, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = this.beaconHitFlash > 0.2 ? '#fb7185' : ratio > 0.38 ? '#f59e0b' : '#e11d48';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, ARENA_BOUNDS.beaconRadius + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.stroke();

    // Stone brass pedestal
    ctx.fillStyle = '#1b222c';
    ctx.strokeStyle = '#8b6e3c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, ARENA_BOUNDS.beaconRadius - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotating faceted solar crystal
    ctx.rotate(this.globalTime * 0.55);
    const crystalColor = this.beaconHitFlash > 0.2 ? '#fecdd3' : '#fbbf24';
    ctx.fillStyle = crystalColor;
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      const r = i % 2 === 0 ? 21 : 14;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright inner heart
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawPlayer(ctx: CanvasRenderingContext2D): void {
    const p = this.player;
    const blink = p.invulnTimer > 0 && Math.floor(this.globalTime * 20) % 2 === 0;

    ctx.save();
    ctx.translate(p.x, p.y);

    // Contact shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 17, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(p.angle);
    if (blink) ctx.globalAlpha = 0.55;

    // Pulse ready halo
    if (p.pulseCharge >= 100) {
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.45 + 0.35 * Math.sin(this.globalTime * 7)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Brass solar lance barrel
    const kick = p.recoil;
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#141a21';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(4 - kick, -5.5, 22, 11, 3);
    ctx.fill();
    ctx.stroke();

    // Barrel bright tip
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(21 - kick, -2.5, 5, 5);

    // Guardian chassis (warm ivory + slate + gold)
    ctx.fillStyle = p.hitFlash > 0.2 ? '#fecdd3' : '#f4efe6';
    ctx.strokeStyle = '#141a21';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Shoulder fins
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.moveTo(-12, -11);
    ctx.lineTo(3, -15);
    ctx.lineTo(0, -8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-12, 11);
    ctx.lineTo(3, 15);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();

    // Glowing solar core
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(-1, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: EnemyEntity): void {
    ctx.save();
    ctx.translate(e.x, e.y);

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 7, e.radius * 0.95, e.radius * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(e.angle);
    const flash = e.hitFlash > 0.25;

    if (e.kind === 'scarab') {
      ctx.fillStyle = flash ? '#fef3c7' : '#be123c';
      ctx.strokeStyle = '#0e1319';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(-4, -12);
      ctx.lineTo(-14, 0);
      ctx.lineTo(-4, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'shield') {
      // Heavy iron hexagon
      ctx.fillStyle = flash ? '#fef3c7' : '#334155';
      ctx.strokeStyle = '#0e1319';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        const r = e.radius;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crimson core
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.arc(-2, 0, 7, 0, Math.PI * 2);
      ctx.fill();

      // Curved steel frontal shield
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 3, -0.78, 0.78);
      ctx.stroke();
    } else if (e.kind === 'gunner') {
      ctx.fillStyle = flash ? '#fef3c7' : '#9f1239';
      ctx.strokeStyle = '#0e1319';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-13, -13);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-13, 13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(1, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'boss') {
      // Grand octagonal colossus
      ctx.rotate(e.spinOffset * 0.45);
      ctx.fillStyle = flash ? '#fef3c7' : '#292524';
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        const r = e.radius;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#be123c';
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Small crisp HP bar above damaged non-boss enemies
    if (e.kind !== 'boss' && e.hp < e.maxHp) {
      const bw = e.radius * 1.9;
      const bh = 4;
      const bx = e.x - bw * 0.5;
      const by = e.y - e.radius - 11;
      ctx.fillStyle = 'rgba(14, 19, 25, 0.8)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), bh);
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D): void {
    for (const proj of this.projectiles) {
      ctx.save();
      if (proj.fromPlayer) {
        const angle = Math.atan2(proj.vy, proj.vx);
        ctx.translate(proj.x, proj.y);
        ctx.rotate(angle);
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.roundRect(-10, -3.5, 18, 7, 3.5);
        ctx.fill();
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.roundRect(-2, -2, 8, 4, 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#e11d48';
        ctx.strokeStyle = '#ffe4e6';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawReticle(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = 'rgba(244, 239, 230, 0.82)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-15, 0);
    ctx.lineTo(-6, 0);
    ctx.moveTo(6, 0);
    ctx.lineTo(15, 0);
    ctx.moveTo(0, -15);
    ctx.lineTo(0, -6);
    ctx.moveTo(0, 6);
    ctx.lineTo(0, 15);
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(0, 0, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private emitHud(): void {
    const boss = this.enemies.find((e) => e.kind === 'boss') ?? null;
    this.onHudUpdate({
      state: this.state,
      difficulty: this.difficulty,
      wave: this.wave,
      waveKills: this.waveKills,
      waveTarget: this.waveTarget,
      playerHp: Math.ceil(this.player.hp),
      playerMaxHp: Math.ceil(this.player.maxHp),
      beaconHp: Math.ceil(this.beaconHp),
      beaconMaxHp: Math.ceil(this.beaconMaxHp),
      pulseCharge: Math.floor(this.player.pulseCharge),
      dashCooldownRatio:
        this.player.dashCooldownMax > 0 ? this.player.dashCooldown / this.player.dashCooldownMax : 0,
      combo: this.combo,
      comboTimerRatio: this.comboDuration > 0 ? this.comboTimer / this.comboDuration : 0,
      activeSecretsInArena: this.secrets.length,
      bossHp: boss ? Math.ceil(boss.hp) : 0,
      bossMaxHp: boss ? Math.ceil(boss.maxHp) : 0,
      bossName: boss ? 'Coloso del Bastión' : '',
      scores: { ...this.scores },
      recentEvent: this.recentEvent ? { ...this.recentEvent } : null,
      muted: soundEngine.isMuted(),
      isNewRecord: this.isNewRecord,
      summaryUpgrades: this.summaryUpgrades,
      summaryScenario: this.summaryScenario,
      choiceResolved: this.choiceResolved,
      choiceWasCorrect: this.choiceWasCorrect,
      selectedChoiceId: this.selectedChoiceId,
      elapsedSeconds: Math.floor(this.elapsedSeconds),
      lossReason: this.lossReason,
      godMode: this.godMode,
    });
  }
}
