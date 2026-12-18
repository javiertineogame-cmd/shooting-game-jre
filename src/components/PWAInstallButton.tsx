import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1e2733]/90 px-5 py-3.5 text-sm font-semibold text-[#f4efe6] ring-1 ring-white/15 hover:bg-[#273342] hover:ring-[#f59e0b]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4 text-[#fbbf24]" />
        Instalar app
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1e2733]/85 px-5 py-3.5 text-sm font-medium text-[#cfd7e2] ring-1 ring-white/12 hover:bg-[#273342] hover:text-[#f4efe6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4 text-[#fbbf24]" />
        Instalar en móvil
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090d12]/80 p-4 backdrop-blur-xs">
          <div className="animate-modal-enter w-full max-w-sm rounded-xl bg-[#161d26] p-6 text-[#f4efe6] ring-1 ring-white/12 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-xl font-bold">Instalar Bastión Solar</h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Cerrar guía de instalación"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#9aa7b8] hover:bg-white/10 hover:text-[#f4efe6] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {isIOS ? (
              <p className="mt-3 text-sm leading-relaxed text-[#cfd7e2]">
                En Safari pulsa <strong className="text-[#f4efe6]">Compartir</strong> y elige{' '}
                <strong className="text-[#f4efe6]">Añadir a pantalla de inicio</strong> para jugar a pantalla completa y sin conexión.
              </p>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-[#cfd7e2]">
                En Android (Chrome) abre el menú <strong className="text-[#f4efe6]">⋮</strong> y toca{' '}
                <strong className="text-[#f4efe6]">Instalar aplicación</strong> o{' '}
                <strong className="text-[#f4efe6]">Añadir a pantalla de inicio</strong>.
              </p>
            )}
            <p className="mt-3 text-xs leading-relaxed text-[#9aa7b8]">
              Si prefieres generar un archivo <strong className="text-[#cfd7e2]">.apk</strong> nativo, sube el proyecto a GitHub y empaquétalo con PWABuilder o Capacitor.
            </p>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-lg bg-[#f59e0b] px-4 py-2.5 text-sm font-semibold text-[#0e1319] hover:bg-[#fbbf24] transition-colors cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
}
