"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ShieldCheck, Sparkles, X, ZoomIn } from "lucide-react";
import { companyData } from "@/content/company";

interface FounderPortraitProps {
  src?: string;
  alt?: string;
  frameClassName?: string;
  wrapperClassName?: string;
  showVerifiedBadge?: boolean;
  badgeClassName?: string;
  badgeIconClassName?: string;
}

export default function FounderPortrait({
  src = "/brand/founder/saqib-ahmad-bhat.jpg?v=2",
  alt = "Saqib Ahmad Bhat — Founder & Lead Architect, InfraSense AI",
  frameClassName = "w-20 h-20 rounded-2xl border-2 border-accent/40",
  wrapperClassName = "relative shrink-0 self-start sm:self-auto",
  showVerifiedBadge = true,
  badgeClassName = "absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-md",
  badgeIconClassName = "w-3 h-3",
}: FounderPortraitProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [rollCount, setRollCount] = useState(0);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const glareRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const resetTiltImmediate = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (tiltRef.current) {
      tiltRef.current.style.transform = "rotateX(0deg) rotateY(0deg)";
    }
    if (glareRef.current) {
      glareRef.current.style.opacity = "0";
    }
  }, []);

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
    resetTiltImmediate();
    closeTimerRef.current = setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
      closeTimerRef.current = null;
    }, 320);
  }, [isClosing, resetTiltImmediate]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isClosing || e.pointerType === "touch") return;
    if (!tiltRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    const rx = (-ny * 12).toFixed(2);
    const ry = (nx * 14).toFixed(2);
    const gx = (50 + nx * 32).toFixed(1);
    const gy = (50 + ny * 32).toFixed(1);

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      if (tiltRef.current) {
        tiltRef.current.style.transitionDuration = "140ms";
        tiltRef.current.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
      }
      if (glareRef.current) {
        glareRef.current.style.opacity = "1";
        glareRef.current.style.background = `radial-gradient(circle at ${gx}% ${gy}%, rgba(255,255,255,0.22), transparent 55%)`;
      }
    });
  };

  const handlePointerLeave = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      if (tiltRef.current) {
        tiltRef.current.style.transitionDuration = "450ms";
        tiltRef.current.style.transform = "rotateX(0deg) rotateY(0deg)";
      }
      if (glareRef.current) {
        glareRef.current.style.opacity = "0";
      }
    });
  };

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleClose();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, handleClose]);

  const hopClass =
    rollCount === 0 ? "" : rollCount % 2 === 1 ? "founder-hop-a" : "founder-hop-b";
  const spinClass =
    rollCount === 0 ? "" : rollCount % 2 === 1 ? "founder-spin-a" : "founder-spin-b";

  const modal =
    isOpen && typeof document !== "undefined"
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${companyData.founder} — ${companyData.designation}`}
            onClick={handleClose}
            className={`fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-slate-950/88 backdrop-blur-sm ${
              isClosing ? "founder-backdrop-out" : "founder-backdrop-in"
            }`}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`relative flex flex-col items-center max-w-[92vw] ${
                isClosing ? "founder-stage-out" : "founder-stage-in"
              }`}
            >
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close enlarged portrait"
                className="absolute -top-3 -right-3 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-slate-900/90 text-gray-200 shadow-xl transition-transform duration-300 hover:scale-110 hover:rotate-90 hover:border-teal-400/60 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="relative flex items-center justify-center">
                <div
                  className="pointer-events-none absolute -inset-12 rounded-full"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(20,184,166,0.34) 0%, rgba(59,130,246,0.14) 45%, transparent 72%)",
                  }}
                />

                <div className="founder-perspective relative z-10">
                  <div
                    className={`founder-preserve-3d ${
                      isClosing ? "founder-pop-out" : "founder-pop-in"
                    }`}
                  >
                    <div
                      className={`founder-preserve-3d ${
                        isClosing ? "founder-roll-out" : "founder-roll-in"
                      }`}
                    >
                      <div
                        ref={tiltRef}
                        onPointerMove={handlePointerMove}
                        onPointerLeave={handlePointerLeave}
                        className="founder-preserve-3d transition-transform ease-out"
                        style={{
                          transform: "rotateX(0deg) rotateY(0deg)",
                          transitionDuration: "450ms",
                        }}
                      >
                        <div className={`founder-preserve-3d ${hopClass}`}>
                          <div
                            onClick={() => setRollCount((c) => c + 1)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                setRollCount((c) => c + 1);
                              }
                            }}
                            aria-label="Tap to roll portrait in 3D again"
                            className={`founder-preserve-3d relative p-1.5 rounded-[2rem] cursor-pointer select-none touch-manipulation ${spinClass}`}
                          >
                            <div
                              className="pointer-events-none absolute inset-1.5 rounded-3xl border border-teal-500/50 bg-slate-900"
                              style={{ transform: "translateZ(-6px)" }}
                            />

                            <div
                              className="founder-backface-hidden pointer-events-none absolute inset-1.5 rounded-3xl border-2 border-teal-400/75 bg-gradient-to-br from-slate-900 via-slate-950 to-teal-950 flex flex-col items-center justify-center p-6 text-center shadow-[0_18px_45px_rgba(20,184,166,0.28)]"
                              style={{ transform: "rotateY(180deg) translateZ(12px)" }}
                            >
                              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-teal-400/40 bg-teal-500/15 text-teal-300 shadow-[0_0_24px_rgba(20,184,166,0.25)] mb-4">
                                <ShieldCheck className="w-8 h-8" />
                              </div>
                              <div className="text-xs font-mono uppercase tracking-[0.22em] text-teal-400 font-bold">
                                {companyData.name}
                              </div>
                              <div className="mt-1 text-lg font-bold text-white">
                                {companyData.founder}
                              </div>
                              <div className="mt-1 text-xs text-gray-300">
                                {companyData.designation}
                              </div>
                              <div className="mt-4 rounded-full border border-teal-400/30 bg-teal-500/10 px-3 py-1 text-[10px] font-mono text-teal-300">
                                {companyData.udyamRegistration}
                              </div>
                            </div>

                            <div className="founder-preserve-3d founder-backface-hidden relative">
                              <div className="founder-backface-hidden relative w-[min(82vw,360px)] sm:w-[390px] aspect-[1102/1427] max-h-[68vh] rounded-3xl overflow-hidden border-2 border-teal-400/75 bg-white shadow-[0_18px_45px_rgba(20,184,166,0.28)]">
                                <img
                                  src={src}
                                  alt={alt}
                                  className="w-full h-full object-cover object-top"
                                />
                                <div
                                  ref={glareRef}
                                  className="pointer-events-none absolute inset-0 transition-opacity duration-300 opacity-0"
                                />
                              </div>

                              <span
                                className="founder-backface-hidden pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-teal-400/40 bg-slate-950/90 px-3 py-1 text-[11px] font-mono font-semibold text-teal-300 shadow-lg"
                                style={{ transform: "translateZ(26px)" }}
                              >
                                <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
                                Verified Founder
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="founder-caption-up mt-4 w-full max-w-[390px] rounded-2xl border border-white/15 bg-slate-900/95 px-5 py-3.5 text-center shadow-2xl">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-widest text-teal-400">
                  <Sparkles className="w-3 h-3" />
                  {companyData.designation}
                </div>
                <h4 className="mt-0.5 text-lg font-bold text-white tracking-tight">
                  {companyData.founder}
                </h4>
                <p className="text-xs text-gray-300 mt-0.5">
                  {companyData.name} · AIoT Road Infrastructure Intelligence
                </p>
                <div className="mt-2 flex items-center justify-center gap-2 text-[10px] font-mono text-gray-400">
                  <span className="text-teal-300">{companyData.udyamRegistration}</span>
                  <span>·</span>
                  <span>Tap photo for 3D roll · Esc to close</span>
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
        aria-label={`View enlarged 3D portrait of ${companyData.founder}`}
        title="Tap for 3D enlarged portrait"
        className={`${wrapperClassName} founder-perspective group/avatar cursor-pointer touch-manipulation rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400`}
      >
        <div
          className={`relative overflow-hidden transition-all duration-500 ease-out group-hover/avatar:[transform:rotateY(18deg)_rotateX(8deg)_scale(1.08)] group-hover/avatar:border-teal-300 group-hover/avatar:shadow-[0_0_24px_rgba(20,184,166,0.35)] active:scale-95 ${frameClassName}`}
        >
          <img src={src} alt={alt} className="w-full h-full object-cover object-top" />
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/35 opacity-0 transition-opacity duration-200 group-hover/avatar:opacity-100">
            <ZoomIn className="w-5 h-5 text-white drop-shadow" />
          </span>
        </div>
        {showVerifiedBadge && (
          <span title="Verified Founder" className={`pointer-events-none ${badgeClassName}`}>
            <ShieldCheck className={badgeIconClassName} />
          </span>
        )}
      </button>
      {modal}
    </>
  );
}
