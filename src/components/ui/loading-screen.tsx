import React, { useEffect, useState } from "react";

interface LoadingScreenProps {
  duration?: number;
  onComplete?: () => void;
}

export function LoadingScreen({ duration = 4000, onComplete }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [statusIndex, setStatusIndex] = useState(0);
  const [isFadingOut, setIsFadingOut] = useState(false);

  const statusMessages = [
    "Initializing Practice Management System...",
    "Securing enterprise session...",
    "Synchronizing workspace records...",
    "Preparing your dashboard...",
    "Welcome to Linear Audit"
  ];

  const onCompleteRef = React.useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const startTime = Date.now();
    const intervalMs = 25;
    let hasFaded = false;

    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);

      if (pct < 25) {
        setStatusIndex(0);
      } else if (pct < 50) {
        setStatusIndex(1);
      } else if (pct < 75) {
        setStatusIndex(2);
      } else if (pct < 95) {
        setStatusIndex(3);
      } else {
        setStatusIndex(4);
      }

      if (elapsed >= duration - 400 && !hasFaded) {
        hasFaded = true;
        setIsFadingOut(true);
      }

      if (elapsed >= duration) {
        clearInterval(timer);
        onCompleteRef.current?.();
      }
    }, intervalMs);

    return () => clearInterval(timer);
  }, [duration]);

  return (
    <div
      className={`fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-white select-none transition-opacity duration-500 ease-out ${
        isFadingOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
      style={{ minHeight: "100vh" }}
    >
      {/* Subtle ambient decorative gradient circles */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-gradient-to-tr from-[#191971]/5 via-[#272769]/8 to-amber-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 w-full flex justify-center text-center pointer-events-none">
        <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          Linear Audit Practice Management System • Enterprise Cloud
        </span>
      </div>

      <div className="relative z-10 flex flex-col items-center max-w-md w-full px-8">
        {/* Animated Brand Logo Container */}
        <div className="relative flex items-center justify-center mb-8">
          {/* Subtle pulse aura */}
          <div className="absolute inset-0 scale-110 bg-indigo-50/50 rounded-2xl filter blur-xl animate-pulse" />

          {/* SVG Logo */}
          <div className="relative animate-in fade-in zoom-in-95 duration-1000 ease-out">
            <img
              src="/linear-audit-logo.svg"
              alt="Linear Audit"
              className="w-72 sm:w-84 md:w-96 h-auto drop-shadow-sm select-none transition-transform duration-700 hover:scale-105"
            />
          </div>
        </div>

        {/* Dynamic Loading Progress Bar */}
        <div className="w-full space-y-3">
          <div className="relative w-full h-1.5 bg-slate-100 rounded-full overflow-hidden shadow-inner">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#191971] via-[#272769] to-[#E0A95C] transition-all duration-75 ease-out shadow-[0_0_12px_rgba(25,25,113,0.35)]"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 font-medium px-0.5">
            <span className="flex items-center gap-2 text-slate-600 font-medium tracking-tight">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#191971] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#191971]" />
              </span>
              {statusMessages[statusIndex]}
            </span>
            <span className="tabular-nums font-semibold text-[#191971]">
              {progress}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
