import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import { CORRECT_CHOICE_POINTS, DIFFICULTY_CONFIGS } from '../game/data';
import { HudSnapshot, UpgradeId } from '../game/types';

interface WaveModalProps {
  hud: HudSnapshot;
  onSelectChoice: (optionId: string) => void;
  onSelectUpgrade: (upgradeId: UpgradeId) => void;
}

export function WaveModal({
  hud,
  onSelectChoice,
  onSelectUpgrade,
}: WaveModalProps) {
  const scenario = hud.summaryScenario;
  const potentialChoicePts = Math.round(
    CORRECT_CHOICE_POINTS * DIFFICULTY_CONFIGS[hud.difficulty].scoreMult
  );

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#090d12]/78 p-4 backdrop-blur-xs">
      <div className="animate-modal-enter w-full max-w-2xl rounded-xl bg-[#161d26] p-6 sm:p-7 text-[#f4efe6] ring-1 ring-white/12 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs font-medium text-[#fbbf24]">
              Oleada {hud.wave} completada
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              {!hud.choiceResolved
                ? 'Decisión táctica del Faro'
                : 'Elige una mejora'}
            </h2>
          </div>
          <div className="text-right">
            <span className="text-xs text-[#9aa7b8] block">Puntuación</span>
            <span className="font-mono-num text-xl font-semibold text-[#fbbf24]">
              {hud.scores.total.toLocaleString('es-ES')} pts
            </span>
          </div>
        </div>

        {/* Step 1: Tactical Choice for bonus score points */}
        {!hud.choiceResolved && scenario ? (
          <div className="mt-5">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-base font-semibold text-[#f4efe6]">
                {scenario.title}
              </h3>
              <span className="text-xs font-mono-num text-[#6ee7b7] whitespace-nowrap">
                +{potentialChoicePts} pts si aciertas
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-[#cfd7e2]">
              {scenario.situation}
            </p>

            <div className="mt-4 grid gap-2.5">
              {scenario.options.map((opt, idx) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectChoice(opt.id)}
                  className="group flex items-center justify-between gap-4 rounded-lg bg-[#1e2733] px-4 py-3 text-left ring-1 ring-white/8 transition-colors hover:bg-[#263140] hover:ring-[#f59e0b]/60 cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#f4efe6]">
                      <span className="mr-2 font-mono-num text-xs text-[#9aa7b8]">
                        {idx + 1}.
                      </span>
                      {opt.label}
                    </div>
                    <div className="mt-0.5 text-xs text-[#9aa7b8]">
                      {opt.effectHint}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#9aa7b8] group-hover:text-[#fbbf24] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Step 2: Choice Feedback + Pick 1 of 3 Upgrades */
          <div className="mt-5">
            {scenario && hud.choiceWasCorrect !== null && (
              <div
                className={`mb-5 flex items-start gap-3 rounded-lg p-3.5 text-sm ring-1 ${
                  hud.choiceWasCorrect
                    ? 'bg-[#10b981]/10 text-[#d1fae5] ring-[#10b981]/30'
                    : 'bg-[#e11d48]/10 text-[#ffe4e6] ring-[#e11d48]/30'
                }`}
              >
                {hud.choiceWasCorrect ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 text-[#34d399] shrink-0" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 text-[#fb7185] shrink-0" />
                )}
                <div>
                  <span className="font-semibold">
                    {hud.choiceWasCorrect
                      ? `+${potentialChoicePts} pts · Faro +10 · Pulso +20%. `
                      : 'Sin bonificación en esta ronda. '}
                  </span>
                  <span className="text-[#e2e8f0]">
                    {hud.choiceWasCorrect
                      ? scenario.correctFeedback
                      : scenario.wrongFeedback}
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {hud.summaryUpgrades.map((upg, idx) => (
                <button
                  key={upg.id}
                  type="button"
                  onClick={() => onSelectUpgrade(upg.id)}
                  className="flex flex-col justify-between rounded-lg bg-[#1e2733] p-4 text-left ring-1 ring-white/10 transition-colors hover:bg-[#273342] hover:ring-[#f59e0b]/70 cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-num text-[#9aa7b8]">{idx + 1}</span>
                      <span
                        className={`font-semibold ${
                          upg.accent === 'sage'
                            ? 'text-[#34d399]'
                            : upg.accent === 'solar'
                              ? 'text-[#fbbf24]'
                              : 'text-[#e2e8f0]'
                        }`}
                      >
                        {upg.statLabel}
                      </span>
                    </div>
                    <h4 className="mt-2 font-display text-base font-bold text-[#f4efe6]">
                      {upg.title}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-[#b6c2d1]">
                      {upg.description}
                    </p>
                  </div>
                  <div className="mt-4 text-xs font-medium text-[#fbbf24]">
                    Continuar a oleada {hud.wave + 1} →
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Live Score Breakdown Strip */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-white/10 pt-3.5 text-xs text-[#9aa7b8]">
          <span>
            Enemigos:{' '}
            <strong className="font-mono-num text-[#f4efe6]">
              {hud.scores.enemyPoints.toLocaleString('es-ES')}
            </strong>{' '}
            ({hud.scores.enemiesDefeated})
          </span>
          <span>
            Secretos:{' '}
            <strong className="font-mono-num text-[#fde68a]">
              {hud.scores.secretPoints.toLocaleString('es-ES')}
            </strong>{' '}
            ({hud.scores.secretsFound})
          </span>
          <span>
            Decisiones:{' '}
            <strong className="font-mono-num text-[#6ee7b7]">
              {hud.scores.choicePoints.toLocaleString('es-ES')}
            </strong>{' '}
            ({hud.scores.correctChoices}/{hud.scores.totalChoices})
          </span>
        </div>
      </div>
    </div>
  );
}
