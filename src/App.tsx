/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { GameHud } from './components/GameHud';
import { GameOverModal } from './components/GameOverModal';
import { PauseModal } from './components/PauseModal';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';
import { WaveModal } from './components/WaveModal';
import { BastionEngine } from './game/engine';
import {
  clearStats,
  exportBackupToFolder,
  importBackupFromFile,
  loadStats,
} from './game/storage';
import { Difficulty, EnemyKind, HudSnapshot, PersistentStats, UpgradeId } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  state: 'TITLE_MENU',
  difficulty: 'classic',
  wave: 1,
  waveKills: 0,
  waveTarget: 8,
  playerHp: 100,
  playerMaxHp: 100,
  beaconHp: 120,
  beaconMaxHp: 120,
  pulseCharge: 40,
  dashCooldownRatio: 0,
  combo: 1,
  comboTimerRatio: 0,
  activeSecretsInArena: 0,
  bossHp: 0,
  bossMaxHp: 0,
  bossName: '',
  scores: {
    total: 0,
    enemyPoints: 0,
    secretPoints: 0,
    choicePoints: 0,
    enemiesDefeated: 0,
    secretsFound: 0,
    correctChoices: 0,
    totalChoices: 0,
    maxCombo: 1,
  },
  recentEvent: null,
  muted: false,
  isNewRecord: false,
  summaryUpgrades: [],
  summaryScenario: null,
  choiceResolved: false,
  choiceWasCorrect: null,
  selectedChoiceId: null,
  elapsedSeconds: 0,
  lossReason: null,
  godMode: false,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BastionEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [stats, setStats] = useState<PersistentStats>(() => loadStats());
  const [adminOpen, setAdminOpen] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new BastionEngine(canvas, (snapshot) => {
      setHud(snapshot);
      if (snapshot.state === 'GAME_OVER' || snapshot.state === 'TITLE_MENU') {
        setStats(loadStats());
      }
    });
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'F2') {
        e.preventDefault();
        setAdminOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleDifficultyChange = (d: Difficulty) => {
    engineRef.current?.setDifficulty(d);
  };

  const handleStart = () => {
    engineRef.current?.startNewGame();
  };

  const handleToggleMute = () => {
    engineRef.current?.toggleMute();
  };

  const handleTogglePause = () => {
    engineRef.current?.togglePause();
  };

  const handleTriggerPulse = () => {
    engineRef.current?.triggerPulse();
  };

  const handleTriggerDash = () => {
    engineRef.current?.triggerDash();
  };

  const handleTouchMove = (dx: number, dy: number, firing: boolean) => {
    engineRef.current?.setTouchMove(dx, dy, firing);
  };

  const handleSelectChoice = (optionId: string) => {
    engineRef.current?.submitTacticalChoice(optionId);
  };

  const handleSelectUpgrade = (upgradeId: UpgradeId) => {
    engineRef.current?.selectUpgradeAndContinue(upgradeId);
  };

  const handleReturnTitle = () => {
    setAdminOpen(false);
    engineRef.current?.returnToTitle();
    setStats(loadStats());
  };

  const handleToggleAdmin = () => setAdminOpen((prev) => !prev);
  const handleAdminAddScore = (kind: 'enemy' | 'secret' | 'choice', points: number) => {
    engineRef.current?.adminAddScore(kind, points);
  };
  const handleAdminResetScore = () => engineRef.current?.adminResetScore();
  const handleAdminHealAll = () => engineRef.current?.adminHealAll();
  const handleAdminFillPulse = () => engineRef.current?.adminFillPulse();
  const handleAdminToggleGodMode = () => engineRef.current?.adminToggleGodMode();
  const handleAdminSpawnEnemy = (kind: EnemyKind) => engineRef.current?.adminSpawnEnemy(kind);
  const handleAdminSpawnSecret = () => engineRef.current?.adminSpawnSecret();
  const handleAdminClearEnemies = () => engineRef.current?.adminClearEnemies();
  const handleAdminSkipWave = () => engineRef.current?.adminSkipWave();
  const handleAdminJumpBossWave = () => engineRef.current?.adminJumpToBossWave();
  const handleAdminClearStats = () => {
    setStats(clearStats());
  };

  const handleExportBackup = async () => {
    const latestStats = loadStats();
    const currentRun =
      hud.state !== 'TITLE_MENU' ? { wave: hud.wave, scores: hud.scores } : undefined;
    return exportBackupToFolder(latestStats, currentRun);
  };

  const handleImportBackup = async (file: File) => {
    const restored = await importBackupFromFile(file);
    setStats(restored);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0e1319]">
      {/* Full-viewport live game canvas */}
      <canvas
        ref={canvasRef}
        className={`block h-full w-full ${hud.state === 'PLAYING' ? 'cursor-none' : 'cursor-default'}`}
      />

      {/* Title Screen overlay */}
      {hud.state === 'TITLE_MENU' && (
        <div className="absolute inset-0 z-30">
          <TitleScreen
            difficulty={hud.difficulty}
            stats={stats}
            onDifficultyChange={handleDifficultyChange}
            onStart={handleStart}
          />
        </div>
      )}

      {/* Active HUD */}
      {hud.state !== 'TITLE_MENU' && (
        <GameHud
          hud={hud}
          adminOpen={adminOpen}
          onToggleAdmin={handleToggleAdmin}
          onToggleMute={handleToggleMute}
          onTogglePause={handleTogglePause}
          onTriggerPulse={handleTriggerPulse}
        />
      )}

      {/* Local Admin Testing Drawer */}
      {adminOpen && hud.state !== 'TITLE_MENU' && (
        <AdminPanel
          hud={hud}
          stats={stats}
          onClose={() => setAdminOpen(false)}
          onAddScore={handleAdminAddScore}
          onResetScore={handleAdminResetScore}
          onHealAll={handleAdminHealAll}
          onFillPulse={handleAdminFillPulse}
          onToggleGodMode={handleAdminToggleGodMode}
          onSpawnEnemy={handleAdminSpawnEnemy}
          onSpawnSecret={handleAdminSpawnSecret}
          onClearEnemies={handleAdminClearEnemies}
          onSkipWave={handleAdminSkipWave}
          onJumpBossWave={handleAdminJumpBossWave}
          onClearStats={handleAdminClearStats}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
        />
      )}

      {/* Touch controls during active mobile play */}
      {hud.state === 'PLAYING' && (
        <TouchControls
          pulseReady={hud.pulseCharge >= 100}
          dashReady={hud.dashCooldownRatio <= 0}
          onMove={handleTouchMove}
          onDash={handleTriggerDash}
          onPulse={handleTriggerPulse}
        />
      )}

      {/* Between-wave Tactical Choice + Upgrade Modal */}
      {hud.state === 'ROUND_SUMMARY' && (
        <WaveModal
          hud={hud}
          onSelectChoice={handleSelectChoice}
          onSelectUpgrade={handleSelectUpgrade}
        />
      )}

      {/* Pause Modal */}
      {hud.state === 'PAUSED' && (
        <PauseModal
          hud={hud}
          onResume={handleTogglePause}
          onRestart={handleStart}
          onTitle={handleReturnTitle}
        />
      )}

      {/* Game Over Modal */}
      {hud.state === 'GAME_OVER' && (
        <GameOverModal
          hud={hud}
          stats={stats}
          onRestart={handleStart}
          onTitle={handleReturnTitle}
          onExportBackup={handleExportBackup}
        />
      )}
    </div>
  );
}
