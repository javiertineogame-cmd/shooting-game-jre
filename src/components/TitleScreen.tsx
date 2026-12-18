import { useState } from 'react';
import { Play } from 'lucide-react';
import { DIFFICULTY_CONFIGS } from '../game/data';
import { Difficulty, PersistentStats } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  difficulty: Difficulty;
  stats: PersistentStats;
  onDifficultyChange: (d: Difficulty) => void;
  onStart: () => void;
}

const KEY_ART_SRC = '/src/assets/images/bastion_key_art_1797620239884.jpg';
const DIFFICULTIES: Difficulty[] = ['calm', 'classic', 'intense'];

export function TitleScreen({
  difficulty,
  stats,
  onDifficultyChange,
  onStart,
}: TitleScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0e1319] text-[#f4efe6]">
      {/* Key art backdrop with resilient CSS fallback */}
      {!imgFailed ? (
        <img
          src={KEY_ART_SRC}
          alt="Ciudadela de piedra de Bastión Solar con su faro de cristal ámbar al anochecer"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#16202c] via-[#121821] to-[#0b0f14]"
        />
      )}

      {/* Measured contrast scrim */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#0b0f14]/92 via-[#0e1319]/68 to-[#0e1319]/28"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#0b0f14]/90 via-transparent to-[#0b0f14]/40"
      />

      {/* Content layout */}
      <div className="relative z-10 flex h-full w-full flex-col justify-between p-6 sm:p-10 lg:p-14">
        {/* Top quiet wordmark row */}
        <header className="flex items-center justify-between gap-6">
          <span className="font-display text-lg font-semibold tracking-tight text-[#f4efe6] whitespace-nowrap shrink-0">
            Bastión Solar
          </span>
          {stats.gamesPlayed > 0 && (
            <div className="hidden sm:flex items-center gap-3 text-xs text-[#c7d0dc] whitespace-nowrap">
              <span>
                Mejor marca{' '}
                <strong className="font-mono-num text-[#fbbf24]">
                  {stats.bestScore.toLocaleString('es-ES')}
                </strong>
              </span>
              <span aria-hidden="true" className="text-[#5d6b7d]">
                ·
              </span>
              <span>
                Oleada{' '}
                <strong className="font-mono-num text-[#f4efe6]">
                  {stats.bestWave}
                </strong>
              </span>
              <span aria-hidden="true" className="text-[#5d6b7d]">
                ·
              </span>
              <span>
                Secretos{' '}
                <strong className="font-mono-num text-[#f4efe6]">
                  {stats.totalSecrets}
                </strong>
              </span>
            </div>
          )}
        </header>

        {/* Main focal block */}
        <main className="my-auto max-w-xl">
          <h1
            className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.03] tracking-tight text-[#f4efe6]"
            style={{ textWrap: 'balance' }}
          >
            Bastión Solar
          </h1>
          <p className="mt-4 max-w-md text-base sm:text-lg leading-relaxed text-[#cfd7e2]">
            Defiende el cristal central desde las cuatro puertas. Derrota enemigos,
            descubre reliquias ocultas y acierta decisiones tácticas para multiplicar tu puntuación.
          </p>

          {/* Difficulty segmented selector */}
          <div className="mt-8">
            <p className="mb-2 text-xs font-medium text-[#9aa7b8]">Dificultad</p>
            <div
              role="group"
              aria-label="Seleccionar dificultad"
              className="inline-flex items-center gap-1 rounded-lg bg-[#161d26]/90 p-1 ring-1 ring-white/10"
            >
              {DIFFICULTIES.map((id) => {
                const cfg = DIFFICULTY_CONFIGS[id];
                const active = difficulty === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onDifficultyChange(id)}
                    className={`rounded-md px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#f59e0b] text-[#0e1319] font-semibold'
                        : 'text-[#cfd7e2] hover:text-[#f4efe6] hover:bg-white/5'
                    }`}
                  >
                    {cfg.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-[#9aa7b8]">
              {DIFFICULTY_CONFIGS[difficulty].description}
            </p>
          </div>

          {/* Primary action */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStart}
              className="inline-flex items-center justify-center gap-2.5 rounded-lg bg-[#f59e0b] px-7 py-3.5 text-base font-semibold text-[#0e1319] transition-transform duration-150 hover:bg-[#fbbf24] active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="h-4 w-4 fill-current" />
              Jugar ahora
            </button>
            <PWAInstallButton />
          </div>
        </main>

        {/* Bottom concise controls & scoring legend */}
        <footer className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-white/10 pt-4 text-xs text-[#9aa7b8]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              <strong className="text-[#f4efe6]">WASD</strong> Mover
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-[#f4efe6]">Clic</strong> Disparar
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-[#f4efe6]">Espacio</strong> Impulso
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-[#f4efe6]">E</strong> Pulso Solar
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>Inicio: 0 pts</span>
            <span aria-hidden="true">·</span>
            <span>Secretos: +150</span>
            <span aria-hidden="true">·</span>
            <span>Decisiones: +120</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
