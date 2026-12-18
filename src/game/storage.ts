import { PersistentStats, ScoreBreakdown } from './types';

const STORAGE_KEY = 'bastion_solar_stats_v1';

const DEFAULT_STATS: PersistentStats = {
  bestScore: 0,
  bestWave: 0,
  totalEnemies: 0,
  totalSecrets: 0,
  totalCorrectChoices: 0,
  gamesPlayed: 0,
};

export function loadStats(): PersistentStats {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    const parsed = JSON.parse(raw) as Partial<PersistentStats>;
    return {
      bestScore: Number.isFinite(parsed.bestScore) ? Math.max(0, Math.floor(parsed.bestScore!)) : 0,
      bestWave: Number.isFinite(parsed.bestWave) ? Math.max(0, Math.floor(parsed.bestWave!)) : 0,
      totalEnemies: Number.isFinite(parsed.totalEnemies) ? Math.max(0, Math.floor(parsed.totalEnemies!)) : 0,
      totalSecrets: Number.isFinite(parsed.totalSecrets) ? Math.max(0, Math.floor(parsed.totalSecrets!)) : 0,
      totalCorrectChoices: Number.isFinite(parsed.totalCorrectChoices)
        ? Math.max(0, Math.floor(parsed.totalCorrectChoices!))
        : 0,
      gamesPlayed: Number.isFinite(parsed.gamesPlayed) ? Math.max(0, Math.floor(parsed.gamesPlayed!)) : 0,
    };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function saveRunStats(scores: ScoreBreakdown, wave: number): { stats: PersistentStats; isNewRecord: boolean } {
  const prev = loadStats();
  const isNewRecord = scores.total > prev.bestScore && scores.total > 0;
  const next: PersistentStats = {
    bestScore: Math.max(prev.bestScore, scores.total),
    bestWave: Math.max(prev.bestWave, wave),
    totalEnemies: prev.totalEnemies + scores.enemiesDefeated,
    totalSecrets: prev.totalSecrets + scores.secretsFound,
    totalCorrectChoices: prev.totalCorrectChoices + scores.correctChoices,
    gamesPlayed: prev.gamesPlayed + 1,
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota failures
  }
  return { stats: next, isNewRecord };
}

export function clearStats(): PersistentStats {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage failures
  }
  return { ...DEFAULT_STATS };
}

export interface BackupPayload {
  app: 'Bastión Solar';
  version: 1;
  savedAt: string;
  stats: PersistentStats;
  currentRun?: {
    wave: number;
    scores: ScoreBreakdown;
  };
}

function buildBackupFilename(): string {
  const date = new Date().toISOString().slice(0, 10);
  return `bastion-solar-respaldo-${date}.json`;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 150);
}

export async function exportBackupToFolder(
  stats: PersistentStats,
  currentRun?: { wave: number; scores: ScoreBreakdown }
): Promise<'saved' | 'downloaded' | 'cancelled'> {
  const payload: BackupPayload = {
    app: 'Bastión Solar',
    version: 1,
    savedAt: new Date().toISOString(),
    stats,
    currentRun,
  };
  const json = JSON.stringify(payload, null, 2);
  const filename = buildBackupFilename();
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });

  // Try native folder/file picker when supported and permitted
  const win = window as unknown as {
    showSaveFilePicker?: (opts: {
      suggestedName: string;
      types: Array<{ description: string; accept: Record<string, string[]> }>;
    }) => Promise<{
      createWritable: () => Promise<{
        write: (data: Blob) => Promise<void>;
        close: () => Promise<void>;
      }>;
    }>;
  };

  if (typeof win.showSaveFilePicker === 'function') {
    try {
      const handle = await win.showSaveFilePicker({
        suggestedName: filename,
        types: [
          {
            description: 'Respaldo de Bastión Solar (JSON)',
            accept: { 'application/json': ['.json'] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return 'saved';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall back to standard download inside sandboxed iframes
    }
  }

  triggerDownload(blob, filename);
  return 'downloaded';
}

export async function importBackupFromFile(file: File): Promise<PersistentStats> {
  const text = await file.text();
  const parsed = JSON.parse(text) as Partial<BackupPayload>;
  const raw = parsed?.stats ?? (parsed as unknown as Partial<PersistentStats>);
  if (!raw || typeof raw !== 'object') {
    throw new Error('Archivo inválido');
  }
  const sanitize = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;

  const restored: PersistentStats = {
    bestScore: sanitize(raw.bestScore),
    bestWave: sanitize(raw.bestWave),
    totalEnemies: sanitize(raw.totalEnemies),
    totalSecrets: sanitize(raw.totalSecrets),
    totalCorrectChoices: sanitize(raw.totalCorrectChoices),
    gamesPlayed: sanitize(raw.gamesPlayed),
  };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(restored));
  } catch {
    // ignore storage failures
  }
  return restored;
}

