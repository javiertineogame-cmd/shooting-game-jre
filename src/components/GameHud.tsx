import { Pause, SlidersHorizontal, Volume2, VolumeX, Zap } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  adminOpen: boolean;
  onToggleAdmin: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onTriggerPulse: () => void;
}

export function GameHud({
  hud,
  adminOpen,
  onToggleAdmin,
  onToggleMute,
  onTogglePause,
  onTriggerPulse,
}: GameHudProps) {
  const beaconPct = Math.max(0, Math.min(100, (hud.beaconHp / Math.max(1, hud.beaconMaxHp)) * 100));
  const playerPct = Math.max(0, Math.min(100, (hud.playerHp / Math.max(1, hud.playerMaxHp)) * 100));
  const wavePct = Math.max(0, Math.min(100, (hud.waveKills / Math.max(1, hud.waveTarget)) * 100));
  const pulseReady = hud.pulseCharge >= 100;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col">
      {/* Compact single-row top bar */}
      <div className="pointer-events-auto flex items-center justify-between gap-3 bg-[#0e1319]/88 px-3 sm:px-5 py-2.5 backdrop-blur-sm border-b border-white/10">
        {/* Left: Live Score + Combo + Recent Gain */}
        <div className="flex items-baseline gap-3 min-w-0">
          <div className="flex items-baseline gap-2 shrink-0">
            <span className="text-[11px] font-medium text-[#9aa7b8] hidden sm:inline">
              Puntos
            </span>
            <span className="font-mono-num text-xl sm:text-2xl font-semibold leading-none text-[#fbbf24]">
              {hud.scores.total.toLocaleString('es-ES')}
            </span>
            {hud.combo > 1 && (
              <span className="font-mono-num text-xs font-semibold text-[#f4efe6]">
                ×{hud.combo}
              </span>
            )}
          </div>

          {hud.recentEvent && (
            <span
              key={hud.recentEvent.id}
              className={`hidden md:inline-block truncate text-xs font-medium ${
                hud.recentEvent.kind === 'secret'
                  ? 'text-[#fde68a]'
                  : hud.recentEvent.kind === 'choice'
                    ? 'text-[#6ee7b7]'
                    : 'text-[#cbd5e1]'
              }`}
            >
              +{hud.recentEvent.points} · {hud.recentEvent.label}
            </span>
          )}
        </div>

        {/* Center: Wave, Beacon & Player Integrity */}
        <div className="hidden lg:flex items-center gap-6">
          <div className="flex items-center gap-2.5">
            <span className="text-xs text-[#9aa7b8] whitespace-nowrap">
              Oleada{' '}
              <strong className="font-mono-num text-[#f4efe6]">{hud.wave}</strong>
            </span>
            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full bg-[#f59e0b] transition-transform duration-150 origin-left"
                style={{ transform: `scaleX(${wavePct / 100})` }}
              />
            </div>
            <span className="font-mono-num text-[11px] text-[#9aa7b8]">
              {hud.waveKills}/{hud.waveTarget}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#9aa7b8] whitespace-nowrap">Faro</span>
            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full transition-transform duration-150 origin-left ${
                  beaconPct > 38 ? 'bg-[#f59e0b]' : 'bg-[#e11d48]'
                }`}
                style={{ transform: `scaleX(${beaconPct / 100})` }}
              />
            </div>
            <span className="font-mono-num text-[11px] text-[#f4efe6]">
              {hud.beaconHp}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#9aa7b8] whitespace-nowrap">Salud</span>
            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full transition-transform duration-150 origin-left ${
                  playerPct > 35 ? 'bg-[#10b981]' : 'bg-[#e11d48]'
                }`}
                style={{ transform: `scaleX(${playerPct / 100})` }}
              />
            </div>
            <span className="font-mono-num text-[11px] text-[#f4efe6]">
              {hud.playerHp}
            </span>
          </div>
        </div>

        {/* Right: Sub-counters, Pulse button, Audio & Pause */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="hidden xl:flex items-center gap-2 text-xs text-[#9aa7b8] whitespace-nowrap">
            <span>
              Secretos{' '}
              <strong className="font-mono-num text-[#f4efe6]">
                {hud.scores.secretsFound}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Aciertos{' '}
              <strong className="font-mono-num text-[#f4efe6]">
                {hud.scores.correctChoices}
              </strong>
            </span>
          </div>

          <button
            type="button"
            onClick={onTriggerPulse}
            disabled={!pulseReady}
            title={pulseReady ? 'Activar Pulso Solar (E)' : 'Recargando Pulso Solar'}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              pulseReady
                ? 'bg-[#f59e0b] text-[#0e1319] hover:bg-[#fbbf24] cursor-pointer'
                : 'bg-white/5 text-[#9aa7b8] cursor-default'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            <span className="font-mono-num">{hud.pulseCharge}%</span>
          </button>

          <button
            type="button"
            onClick={onToggleAdmin}
            aria-label="Abrir panel de administración"
            aria-pressed={adminOpen}
            title="Panel de administración (F2)"
            className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
              adminOpen
                ? 'bg-[#f59e0b]/20 text-[#fbbf24]'
                : 'text-[#cbd5e1] hover:bg-white/10 hover:text-[#f4efe6]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Admin</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={hud.muted ? 'Activar sonido' : 'Silenciar sonido'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#cbd5e1] hover:bg-white/10 hover:text-[#f4efe6] transition-colors cursor-pointer shrink-0"
          >
            {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onTogglePause}
            aria-label="Pausar juego"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#cbd5e1] hover:bg-white/10 hover:text-[#f4efe6] transition-colors cursor-pointer shrink-0"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Compact mobile/tablet status row (below top bar) */}
      <div className="flex lg:hidden items-center justify-between gap-4 bg-[#0e1319]/65 px-3 py-1 text-[11px] text-[#cbd5e1]">
        <span>
          Oleada <strong className="font-mono-num text-[#f4efe6]">{hud.wave}</strong>{' '}
          ({hud.waveKills}/{hud.waveTarget})
        </span>
        <span>
          Faro <strong className="font-mono-num text-[#fbbf24]">{hud.beaconHp}</strong>
        </span>
        <span>
          Salud <strong className="font-mono-num text-[#10b981]">{hud.playerHp}</strong>
        </span>
      </div>

      {/* Boss bar (only when Coloso is alive) */}
      {hud.bossMaxHp > 0 && (
        <div className="mx-auto mt-3 w-full max-w-md px-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#f4efe6] mb-1">
            <span>{hud.bossName}</span>
            <span className="font-mono-num text-[#fda4af]">
              {hud.bossHp}/{hud.bossMaxHp}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#0e1319]/85 ring-1 ring-[#e11d48]/40">
            <div
              className="h-full bg-[#e11d48] transition-transform duration-150 origin-left"
              style={{ transform: `scaleX(${Math.max(0, hud.bossHp / hud.bossMaxHp)})` }}
            />
          </div>
        </div>
      )}

      {/* Subtle cue when god mode or uncollected relic is active */}
      {hud.godMode && (
        <div className="mx-auto mt-2 text-center text-[11px] font-medium text-[#fbbf24] drop-shadow">
          Modo invulnerable activo
        </div>
      )}
      {hud.activeSecretsInArena > 0 && hud.bossMaxHp === 0 && !hud.godMode && (
        <div className="mx-auto mt-2.5 text-center text-[11px] font-medium text-[#fde68a]/85 drop-shadow">
          Reliquia oculta visible en el patio · +150 pts
        </div>
      )}
    </div>
  );
}
