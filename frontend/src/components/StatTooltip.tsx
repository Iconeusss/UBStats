import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ADVANCED_STAT_GLOSSARY, type StatGlossaryEntry } from '../constants/statGlossary';

interface StatTooltipProps {
  statKey?: string;
  entry?: StatGlossaryEntry;
  children: ReactNode;
  className?: string;
}

interface TooltipCoords {
  left: number;
  top: number;
  placement: 'top' | 'bottom';
  arrowLeft: number;
}

const TOOLTIP_WIDTH = 280;
const MARGIN = 12;

export function StatTooltip({ statKey, entry, children, className = '' }: StatTooltipProps) {
  const info = entry ?? (statKey ? ADVANCED_STAT_GLOSSARY[statKey] : undefined);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);

  const open = () => {
    if (!info || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const centerX = rect.left + rect.width / 2;
    const halfW = Math.min(TOOLTIP_WIDTH, vw - MARGIN * 2) / 2;

    let left = centerX - halfW;
    if (left < MARGIN) left = MARGIN;
    if (left + halfW * 2 > vw - MARGIN) left = vw - MARGIN - halfW * 2;

    const arrowLeft = Math.max(16, Math.min(halfW * 2 - 16, centerX - left));

    // Flip below if not enough room above
    const placement: 'top' | 'bottom' = rect.top < 175 ? 'bottom' : 'top';
    const top = placement === 'top' ? rect.top - 8 : rect.bottom + 8;

    setCoords({ left, top, placement, arrowLeft });
  };

  const close = () => setCoords(null);

  useEffect(() => {
    if (!coords) return;
    const onScrollOrResize = () => setCoords(null);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [coords]);

  if (!info) {
    return <span className={className}>{children}</span>;
  }

  return (
    <>
      <span
        ref={triggerRef}
        onMouseEnter={open}
        onMouseLeave={close}
        onFocus={open}
        onBlur={close}
        tabIndex={0}
        className={`inline-flex items-center focus:outline-none ${className}`}
      >
        {children}
      </span>

      {coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="tooltip"
            className="fixed z-[100] pointer-events-none rounded-2xl border border-slate-700/90 shadow-2xl shadow-black/70 backdrop-blur-md p-3.5 text-left text-[11px] leading-relaxed text-slate-200"
            style={{
              left: coords.left,
              top: coords.top,
              width: Math.min(TOOLTIP_WIDTH, window.innerWidth - MARGIN * 2),
              transform: coords.placement === 'top' ? 'translateY(-100%)' : 'translateY(0)',
              backgroundColor: 'var(--bg-tooltip)',
            }}
          >
            {/* Arrow */}
            <span
              className={`absolute w-2.5 h-2.5 rotate-45 bg-slate-950 border-slate-700/90 ${
                coords.placement === 'top'
                  ? '-bottom-[5px] border-r border-b'
                  : '-top-[5px] border-l border-t'
              }`}
              style={{ left: coords.arrowLeft - 5 }}
            />

            <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-slate-800">
              <span className="font-bold text-white text-xs">{info.name}</span>
              <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-black text-[10px] tracking-wide">
                {info.code}
              </span>
            </div>

            <p className="text-slate-300 font-normal">{info.meaning}</p>

            <div className="mt-2 rounded-lg bg-slate-900/90 border border-slate-800 px-2.5 py-1.5">
              <div className="text-[10px] text-slate-500 font-semibold mb-0.5">计算公式</div>
              <code className="text-[10px] text-sky-300 font-mono break-words whitespace-normal leading-snug block">
                {info.formula}
              </code>
            </div>

            {info.note && (
              <div className="mt-1.5 text-[10px] text-amber-300/85 font-normal">
                ※ {info.note}
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  );
}
