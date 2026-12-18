import { useRef, useState } from 'react';
import { Wind, Zap } from 'lucide-react';

interface TouchControlsProps {
  pulseReady: boolean;
  dashReady: boolean;
  onMove: (dx: number, dy: number, firing: boolean) => void;
  onDash: () => void;
  onPulse: () => void;
}

export function TouchControls({
  pulseReady,
  dashReady,
  onMove,
  onDash,
  onPulse,
}: TouchControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activePointerId = useRef<number | null>(null);

  const handlePadPointer = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / maxR, dy / maxR, true);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex md:hidden items-end justify-between px-5">
      {/* Virtual movement stick */}
      <div
        ref={padRef}
        onPointerDown={(e) => {
          activePointerId.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          handlePadPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          handlePadPointer(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          activePointerId.current = null;
          setKnob({ x: 0, y: 0 });
          onMove(0, 0, false);
        }}
        onPointerCancel={() => {
          activePointerId.current = null;
          setKnob({ x: 0, y: 0 });
          onMove(0, 0, false);
        }}
        className="pointer-events-auto relative flex h-24 w-24 items-center justify-center rounded-full bg-[#0e1319]/65 ring-1 ring-white/20 backdrop-blur-xs"
      >
        <div
          className="h-10 w-10 rounded-full bg-[#f59e0b]/85 shadow-md"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* Action buttons */}
      <div className="pointer-events-auto flex items-center gap-3">
        <button
          type="button"
          onClick={onDash}
          disabled={!dashReady}
          aria-label="Impulso"
          className={`flex h-12 w-12 items-center justify-center rounded-full ring-1 transition-colors ${
            dashReady
              ? 'bg-[#1e2733]/90 text-[#f4efe6] ring-white/25'
              : 'bg-[#0e1319]/50 text-[#64748b] ring-white/10'
          }`}
        >
          <Wind className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={onPulse}
          disabled={!pulseReady}
          aria-label="Pulso Solar"
          className={`flex h-14 w-14 items-center justify-center rounded-full ring-1 transition-colors ${
            pulseReady
              ? 'bg-[#f59e0b] text-[#0e1319] ring-[#fde68a]'
              : 'bg-[#0e1319]/50 text-[#64748b] ring-white/10'
          }`}
        >
          <Zap className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}
