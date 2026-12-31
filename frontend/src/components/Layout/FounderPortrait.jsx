import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ShieldCheck, Sparkles, X, ZoomIn } from 'lucide-react';

export default function FounderPortrait({
  src = '/app/founder.jpg?v=2',
  alt = 'Saqib Ahmad Bhat — Founder & Lead Architect, InfraSense AI',
  name = 'Saqib Ahmad Bhat',
  role = 'Founder & Lead Architect',
  organization = 'InfraSense AI · AIoT Road Infrastructure Intelligence',
  udyamId = 'UDYAM-JK-04-0054839',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [rollCount, setRollCount] = useState(0);
  const closeTimerRef = useRef(null);

  const handleOpen = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setIsClosing(false);
    setRollCount(0);
    setIsOpen(true);
  };

  const handleClose = useCallback(() => {
    if (isClosing) return;
    setIsClosing(true);
    closeTimerRef.current = setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
      closeTimerRef.current = null;
    }, 260);
  }, [isClosing]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        handleClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, handleClose]);

  const modal =
    isOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${name} — ${role}`}
            onClick={handleClose}
            className={`fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-slate-950/85 backdrop-blur-md ${
              isClosing ? 'founder-backdrop-out' : 'founder-backdrop-in'
            }`}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`relative flex flex-col items-center max-w-[92vw] ${
                isClosing ? 'founder-roll-pop-out' : ''
              }`}
            >
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close enlarged portrait"
                className="absolute -top-3 -right-3 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-slate-900/90 text-gray-200 shadow-xl backdrop-blur-md transition-all hover:scale-110 hover:rotate-90 hover:border-teal-400/60 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Outer rolling pop-up portrait frame */}
              <div className={isClosing ? '' : 'founder-roll-pop-in'}>
                <div
                  key={rollCount}
                  onClick={() => setRollCount((c) => c + 1)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setRollCount((c) => c + 1);
                    }
                  }}
                  aria-label="Tap to roll portrait again"
                  className={`relative p-1.5 rounded-[2rem] cursor-pointer select-none touch-manipulation ${
                    rollCount > 0 ? 'founder-roll-replay' : ''
                  }`}
                >
                  {/* Animated rotating teal aura border */}
                  <div
                    className="pointer-events-none absolute -inset-1 rounded-[2.15rem] opacity-75 blur-md founder-aura-spin"
                    style={{
                      background:
                        'conic-gradient(from 0deg, rgba(20,184,166,0.85), rgba(59,130,246,0.55), rgba(45,212,191,0.2), rgba(20,184,166,0.85))',
                    }}
                  />

                  <div className="relative w-[min(82vw,360px)] sm:w-[390px] aspect-[1102/1427] max-h-[68vh] rounded-3xl overflow-hidden border-2 border-teal-400/75 bg-white shadow-[0_24px_70px_rgba(20,184,166,0.38)]">
                    <img
                      src={src}
                      alt={alt}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>

                  <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-teal-400/40 bg-slate-950/90 px-3 py-1 text-[11px] font-mono font-semibold text-teal-300 shadow-lg backdrop-blur-md">
                    <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
                    Verified Founder
                  </span>
                </div>
              </div>

              {/* Nameplate caption */}
              <div className="founder-caption-up mt-4 w-full max-w-[390px] rounded-2xl border border-white/15 bg-slate-900/90 px-5 py-3.5 text-center shadow-2xl backdrop-blur-xl">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-widest text-teal-400">
                  <Sparkles className="w-3 h-3" />
                  {role}
                </div>
                <h4 className="mt-0.5 text-lg font-bold text-white tracking-tight">
                  {name}
                </h4>
                <p className="text-xs text-gray-300 mt-0.5">{organization}</p>
                <div className="mt-2 flex items-center justify-center gap-2 text-[10px] font-mono text-gray-400">
                  <span className="text-teal-300">{udyamId}</span>
                  <span>·</span>
                  <span>Tap photo to roll · Esc to close</span>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        aria-label={`View enlarged portrait of ${name}`}
        title="Tap to enlarge portrait"
        className="relative shrink-0 self-start sm:self-auto group/avatar cursor-pointer touch-manipulation rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus-visible:ring-offset-2 focus-visible:ring-offset-dark-950"
      >
        <div className="relative w-20 h-20 rounded-2xl overflow-hidden border-2 border-teal-400/50 shadow-[0_0_20px_rgba(20,184,166,0.2)] transition-all duration-300 group-hover:scale-105 group-hover/avatar:scale-105 group-hover/avatar:rotate-3 group-hover/avatar:border-teal-300 group-hover/avatar:shadow-[0_0_28px_rgba(20,184,166,0.45)] active:scale-95">
          <img
            src={src}
            alt={alt}
            className="w-full h-full object-cover object-top"
          />
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/35 opacity-0 transition-opacity duration-200 group-hover/avatar:opacity-100">
            <ZoomIn className="w-5 h-5 text-white drop-shadow" />
          </span>
        </div>
        <span
          title="Verified Founder"
          className="pointer-events-none absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-teal-500 text-slate-950 shadow-lg ring-2 ring-dark-950"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
        </span>
      </button>
      {modal}
    </>
  );
}
