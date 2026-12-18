import { useRef, useState } from 'react';
import { FolderDown, Shield, Trash2, Upload, X } from 'lucide-react';
import { EnemyKind, HudSnapshot, PersistentStats } from '../game/types';

interface AdminPanelProps {
  hud: HudSnapshot;
  stats: PersistentStats;
  onClose: () => void;
  onAddScore: (kind: 'enemy' | 'secret' | 'choice', points: number) => void;
  onResetScore: () => void;
  onHealAll: () => void;
  onFillPulse: () => void;
  onToggleGodMode: () => void;
  onSpawnEnemy: (kind: EnemyKind) => void;
  onSpawnSecret: () => void;
  onClearEnemies: () => void;
  onSkipWave: () => void;
  onJumpBossWave: () => void;
  onClearStats: () => void;
  onExportBackup: () => Promise<'saved' | 'downloaded' | 'cancelled'>;
  onImportBackup: (file: File) => Promise<void>;
}

export function AdminPanel({
  hud,
  stats,
  onClose,
  onAddScore,
  onResetScore,
  onHealAll,
  onFillPulse,
  onToggleGodMode,
  onSpawnEnemy,
  onSpawnSecret,
  onClearEnemies,
  onSkipWave,
  onJumpBossWave,
  onClearStats,
  onExportBackup,
  onImportBackup,
}: AdminPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  const handleSave = async () => {
    const result = await onExportBackup();
    if (result === 'saved') setBackupMessage('Guardado en la carpeta elegida.');
    else if (result === 'downloaded') setBackupMessage('Archivo JSON descargado.');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await onImportBackup(file);
      setBackupMessage('Respaldo cargado correctamente.');
    } catch {
      setBackupMessage('No se pudo leer el archivo JSON.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <aside
      aria-label="Panel de administración local"
      className="animate-modal-enter pointer-events-auto fixed right-3 top-14 bottom-3 z-40 flex w-[19.5rem] flex-col rounded-xl bg-[#161d26]/96 text-[#f4efe6] ring-1 ring-white/12 shadow-2xl backdrop-blur-sm"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div>
          <h2 className="font-display text-base font-bold leading-tight">
            Panel de administración
          </h2>
          <p className="text-[11px] text-[#9aa7b8]">Pruebas locales · Atajo F2</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar panel de administración"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#9aa7b8] hover:bg-white/10 hover:text-[#f4efe6] transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable control sections */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-5 text-xs">
        {/* Section 1: Score tracking */}
        <section>
          <div className="flex items-baseline justify-between mb-2">
            <h3 className="font-semibold text-[#f4efe6]">Puntuación</h3>
            <span className="font-mono-num text-[#fbbf24] font-semibold">
              {hud.scores.total.toLocaleString('es-ES')} pts
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => onAddScore('enemy', 100)}
              className="rounded-md bg-[#1e2733] px-2 py-2 text-center font-medium text-[#f4efe6] ring-1 ring-white/8 hover:bg-[#273342] transition-colors cursor-pointer"
            >
              +100 Enem.
            </button>
            <button
              type="button"
              onClick={() => onAddScore('secret', 150)}
              className="rounded-md bg-[#1e2733] px-2 py-2 text-center font-medium text-[#fde68a] ring-1 ring-white/8 hover:bg-[#273342] transition-colors cursor-pointer"
            >
              +150 Secr.
            </button>
            <button
              type="button"
              onClick={() => onAddScore('choice', 120)}
              className="rounded-md bg-[#1e2733] px-2 py-2 text-center font-medium text-[#6ee7b7] ring-1 ring-white/8 hover:bg-[#273342] transition-colors cursor-pointer"
            >
              +120 Decis.
            </button>
          </div>
          <button
            type="button"
            onClick={onResetScore}
            className="mt-2 w-full rounded-md bg-transparent px-3 py-1.5 text-center text-[#9aa7b8] ring-1 ring-white/10 hover:bg-white/5 hover:text-[#f4efe6] transition-colors cursor-pointer"
          >
            Reiniciar puntuación a 0
          </button>
        </section>

        {/* Section 2: Player & Beacon state */}
        <section className="border-t border-white/10 pt-4">
          <h3 className="font-semibold text-[#f4efe6] mb-2">Jugador y Faro</h3>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onHealAll}
              className="rounded-md bg-[#1e2733] px-3 py-2 text-left font-medium text-[#34d399] ring-1 ring-white/8 hover:bg-[#273342] transition-colors cursor-pointer"
            >
              Restaurar 100%
            </button>
            <button
              type="button"
              onClick={onFillPulse}
              className="rounded-md bg-[#1e2733] px-3 py-2 text-left font-medium text-[#fbbf24] ring-1 ring-white/8 hover:bg-[#273342] transition-colors cursor-pointer"
            >
              Cargar Pulso
            </button>
          </div>
          <button
            type="button"
            onClick={onToggleGodMode}
            className={`mt-2 flex w-full items-center justify-between rounded-md px-3 py-2 font-medium ring-1 transition-colors cursor-pointer ${
              hud.godMode
                ? 'bg-[#f59e0b]/18 text-[#fbbf24] ring-[#f59e0b]/50'
                : 'bg-[#1e2733] text-[#cfd7e2] ring-white/8 hover:bg-[#273342]'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5" />
              Modo invulnerable
            </span>
            <span className="font-mono-num text-[11px]">
              {hud.godMode ? 'Activo' : 'Inactivo'}
            </span>
          </button>
        </section>

        {/* Section 3: Waves & Spawning */}
        <section className="border-t border-white/10 pt-4">
          <div className="flex items-baseline justify-between mb-2">
            <h3 className="font-semibold text-[#f4efe6]">Oleadas y enemigos</h3>
            <span className="font-mono-num text-[#9aa7b8]">Oleada {hud.wave}</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onSpawnEnemy('scarab')}
              className="rounded-md bg-[#1e2733] px-2.5 py-2 text-left font-medium text-[#f4efe6] ring-1 ring-white/8 hover:bg-[#273342] transition-colors cursor-pointer"
            >
              + Escarabajo
            </button>
            <button
              type="button"
              onClick={() => onSpawnEnemy('shield')}
              className="rounded-md bg-[#1e2733] px-2.5 py-2 text-left font-medium text-[#f4efe6] ring-1 ring-white/8 hover:bg-[#273342] transition-colors cursor-pointer"
            >
              + Coraza
            </button>
            <button
              type="button"
              onClick={() => onSpawnEnemy('gunner')}
              className="rounded-md bg-[#1e2733] px-2.5 py-2 text-left font-medium text-[#f4efe6] ring-1 ring-white/8 hover:bg-[#273342] transition-colors cursor-pointer"
            >
              + Artillero
            </button>
            <button
              type="button"
              onClick={() => onSpawnEnemy('boss')}
              className="rounded-md bg-[#1e2733] px-2.5 py-2 text-left font-medium text-[#fb7185] ring-1 ring-white/8 hover:bg-[#273342] transition-colors cursor-pointer"
            >
              + Coloso
            </button>
          </div>

          <button
            type="button"
            onClick={onSpawnSecret}
            className="mt-1.5 w-full rounded-md bg-[#1e2733] px-3 py-2 text-left font-medium text-[#fde68a] ring-1 ring-white/8 hover:bg-[#273342] transition-colors cursor-pointer"
          >
            Revelar reliquia secreta en el patio
          </button>

          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onSkipWave}
              className="rounded-md bg-[#1e2733] px-2.5 py-2 text-center font-medium text-[#cfd7e2] ring-1 ring-white/8 hover:bg-[#273342] hover:text-[#f4efe6] transition-colors cursor-pointer"
            >
              Siguiente oleada
            </button>
            <button
              type="button"
              onClick={onJumpBossWave}
              className="rounded-md bg-[#1e2733] px-2.5 py-2 text-center font-medium text-[#cfd7e2] ring-1 ring-white/8 hover:bg-[#273342] hover:text-[#f4efe6] transition-colors cursor-pointer"
            >
              Ir a oleada jefe
            </button>
          </div>

          <button
            type="button"
            onClick={onClearEnemies}
            className="mt-1.5 w-full rounded-md bg-transparent px-3 py-1.5 text-center text-[#fda4af] ring-1 ring-[#e11d48]/30 hover:bg-[#e11d48]/10 transition-colors cursor-pointer"
          >
            Despejar enemigos del patio
          </button>
        </section>

        {/* Section 4: Local Saved Records */}
        <section className="border-t border-white/10 pt-4">
          <h3 className="font-semibold text-[#f4efe6] mb-2">Récords locales</h3>
          <div className="space-y-1 text-[#9aa7b8]">
            <div className="flex justify-between">
              <span>Mejor marca</span>
              <span className="font-mono-num text-[#f4efe6]">
                {stats.bestScore.toLocaleString('es-ES')} pts
              </span>
            </div>
            <div className="flex justify-between">
              <span>Partidas jugadas</span>
              <span className="font-mono-num text-[#f4efe6]">{stats.gamesPlayed}</span>
            </div>
            <div className="flex justify-between">
              <span>Secretos totales</span>
              <span className="font-mono-num text-[#f4efe6]">{stats.totalSecrets}</span>
            </div>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#f59e0b] px-2.5 py-2 text-[#0e1319] font-semibold hover:bg-[#fbbf24] transition-colors cursor-pointer whitespace-nowrap"
            >
              <FolderDown className="h-3.5 w-3.5" />
              Guardar
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#1e2733] px-2.5 py-2 text-[#f4efe6] font-medium ring-1 ring-white/10 hover:bg-[#273342] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              Cargar
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
          {backupMessage && (
            <p className="mt-2 text-[11px] text-[#fbbf24]">{backupMessage}</p>
          )}

          <button
            type="button"
            onClick={onClearStats}
            className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-transparent px-3 py-1.5 text-[#9aa7b8] ring-1 ring-white/10 hover:bg-white/5 hover:text-[#fda4af] transition-colors cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Borrar historial local
          </button>
        </section>
      </div>
    </aside>
  );
}
