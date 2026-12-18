import { useState } from 'react';
import { FolderDown, RotateCcw } from 'lucide-react';
import { HudSnapshot, PersistentStats } from '../game/types';

interface GameOverModalProps {
  hud: HudSnapshot;
  stats: PersistentStats;
  onRestart: () => void;
  onTitle: () => void;
  onExportBackup: () => Promise<'saved' | 'downloaded' | 'cancelled'>;
}

export function GameOverModal({
  hud,
  stats,
  onRestart,
  onTitle,
  onExportBackup,
}: GameOverModalProps) {
  const [savedNote, setSavedNote] = useState<string | null>(null);

  const handleSave = async () => {
    const result = await onExportBackup();
    if (result === 'saved') setSavedNote('Puntuación guardada en carpeta.');
    else if (result === 'downloaded') setSavedNote('Respaldo JSON descargado.');
  };
  const mins = Math.floor(hud.elapsedSeconds / 60);
  const secs = hud.elapsedSeconds % 60;
  const timeText = `${mins}:${secs.toString().padStart(2, '0')}`;

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#090d12]/80 p-4 backdrop-blur-xs">
      <div className="animate-modal-enter w-full max-w-lg rounded-xl bg-[#161d26] p-6 sm:p-7 text-[#f4efe6] ring-1 ring-white/12 shadow-2xl">
        <div className="border-b border-white/10 pb-4">
          <p className="text-xs font-medium text-[#fb7185]">
            {hud.lossReason === 'beacon'
              ? 'El Cristal del Faro ha caído'
              : 'Artillero fuera de combate'}
          </p>
          <div className="mt-1 flex items-baseline justify-between gap-3">
            <h2 className="font-display text-3xl font-bold tracking-tight">
              Fin de la partida
            </h2>
            {hud.isNewRecord && (
              <span className="text-xs font-semibold text-[#fbbf24] whitespace-nowrap">
                Nueva mejor marca
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-[#9aa7b8]">
            Oleada {hud.wave} · Tiempo {timeText} · Combo máximo ×{hud.scores.maxCombo}
          </p>
        </div>

        {/* Final score total */}
        <div className="mt-5 flex items-baseline justify-between">
          <span className="text-sm font-medium text-[#cfd7e2]">Puntuación final</span>
          <span className="font-mono-num text-4xl font-semibold text-[#fbbf24]">
            {hud.scores.total.toLocaleString('es-ES')}
          </span>
        </div>

        {/* Detailed point breakdown */}
        <div className="mt-4 space-y-2.5 rounded-lg bg-[#1e2733]/75 p-4 text-sm ring-1 ring-white/6">
          <div className="flex items-center justify-between text-[#cfd7e2]">
            <span>Enemigos derrotados ({hud.scores.enemiesDefeated})</span>
            <span className="font-mono-num text-[#f4efe6]">
              +{hud.scores.enemyPoints.toLocaleString('es-ES')}
            </span>
          </div>
          <div className="flex items-center justify-between text-[#cfd7e2]">
            <span>Secretos encontrados ({hud.scores.secretsFound})</span>
            <span className="font-mono-num text-[#fde68a]">
              +{hud.scores.secretPoints.toLocaleString('es-ES')}
            </span>
          </div>
          <div className="flex items-center justify-between text-[#cfd7e2]">
            <span>
              Decisiones acertadas ({hud.scores.correctChoices}/{hud.scores.totalChoices})
            </span>
            <span className="font-mono-num text-[#6ee7b7]">
              +{hud.scores.choicePoints.toLocaleString('es-ES')}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-white/10 pt-2.5 text-xs text-[#9aa7b8]">
            <span>Mejor marca histórica</span>
            <span className="font-mono-num text-[#f4efe6]">
              {Math.max(stats.bestScore, hud.scores.total).toLocaleString('es-ES')} pts
            </span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#f59e0b] px-5 py-3 text-sm font-semibold text-[#0e1319] hover:bg-[#fbbf24] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            Jugar de nuevo
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="inline-flex items-center justify-center rounded-lg bg-[#1e2733] px-5 py-3 text-sm font-medium text-[#cfd7e2] ring-1 ring-white/10 hover:bg-[#273342] hover:text-[#f4efe6] transition-colors cursor-pointer whitespace-nowrap"
          >
            Menú principal
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-[#9aa7b8]">
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 text-[#cfd7e2] hover:text-[#fbbf24] transition-colors cursor-pointer"
          >
            <FolderDown className="h-3.5 w-3.5" />
            Guardar en carpeta
          </button>
          {savedNote && <span className="text-[#fbbf24]">{savedNote}</span>}
        </div>
      </div>
    </div>
  );
}
