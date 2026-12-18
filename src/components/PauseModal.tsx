import { Play, RotateCcw } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface PauseModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function PauseModal({ hud, onResume, onRestart, onTitle }: PauseModalProps) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#090d12]/74 p-4 backdrop-blur-xs">
      <div className="animate-modal-enter w-full max-w-md rounded-xl bg-[#161d26] p-6 text-[#f4efe6] ring-1 ring-white/12 shadow-2xl">
        <div className="flex items-baseline justify-between border-b border-white/10 pb-3.5">
          <h2 className="font-display text-2xl font-bold tracking-tight">Pausa</h2>
          <span className="text-xs text-[#9aa7b8]">Oleada {hud.wave}</span>
        </div>

        {/* Live score breakdown */}
        <div className="mt-4 space-y-2 text-sm">
          <div className="flex items-center justify-between text-[#cfd7e2]">
            <span>Enemigos ({hud.scores.enemiesDefeated})</span>
            <span className="font-mono-num text-[#f4efe6]">
              {hud.scores.enemyPoints.toLocaleString('es-ES')} pts
            </span>
          </div>
          <div className="flex items-center justify-between text-[#cfd7e2]">
            <span>Secretos ({hud.scores.secretsFound})</span>
            <span className="font-mono-num text-[#fde68a]">
              {hud.scores.secretPoints.toLocaleString('es-ES')} pts
            </span>
          </div>
          <div className="flex items-center justify-between text-[#cfd7e2]">
            <span>
              Decisiones ({hud.scores.correctChoices}/{hud.scores.totalChoices})
            </span>
            <span className="font-mono-num text-[#6ee7b7]">
              {hud.scores.choicePoints.toLocaleString('es-ES')} pts
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-white/10 pt-2.5 font-semibold">
            <span>Total actual</span>
            <span className="font-mono-num text-lg text-[#fbbf24]">
              {hud.scores.total.toLocaleString('es-ES')} pts
            </span>
          </div>
        </div>

        <div className="mt-5 text-xs text-[#9aa7b8] leading-relaxed">
          WASD mover · Clic disparar · Espacio impulso · E o clic derecho pulso solar · P pausar
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#f59e0b] px-4 py-2.5 text-sm font-semibold text-[#0e1319] hover:bg-[#fbbf24] transition-colors cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" />
            Continuar partida
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1e2733] px-4 py-2.5 text-sm font-medium text-[#f4efe6] ring-1 ring-white/10 hover:bg-[#273342] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reiniciar
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="inline-flex items-center justify-center rounded-lg bg-[#1e2733] px-4 py-2.5 text-sm font-medium text-[#cfd7e2] ring-1 ring-white/10 hover:bg-[#273342] hover:text-[#f4efe6] transition-colors cursor-pointer whitespace-nowrap"
            >
              Menú principal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
