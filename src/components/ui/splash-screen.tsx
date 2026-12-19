import React, { useEffect, useState, useRef } from "react";
import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { pmsStore } from "@/lib/data/store";

interface SplashScreenProps {
  onComplete?: () => void;
  isReady?: boolean;
  subtitle?: string;
}

/**
 * Enterprise Splash Screen for AuditOne
 * Precision matched to Flarenet / AuditOne Brand Identity:
 *
 * Brand Palette:
 * - Brand Deep Midnight Navy: #080918 / #0C0D24 / #16173D
 * - Brand Royal Navy Aura: #272769
 * - Brand Gold Accent: #E0A95C / #F6E4C5 / #B87A24
 * - Brand Muted Slate/Tint: #8E8CB8 / #9E9CBF
 *
 * Choreography:
 * 1. 0s - 3s (3000ms):
 *    Center-focused "FLARENET COMPANY" in Brand Gold (#E0A95C) with radiant luxury glow.
 *
 * 2. 3s - 4s (1000ms):
 *    Smooth downward movement from center to footer below the progress bar.
 *    "POWERED BY" prefix smoothly expands in brand muted tint (#8E8CB8).
 *    Subtitle and Progress Bar fade in gracefully.
 *
 * 3. 4s - 5s (1000ms):
 *    "Audit" appears in bold white text.
 *
 * 4. 5s:
 *    The word "One" in Brand Gold rises up next to "Audit".
 *
 * 5. 6s (Exactly 1 sec after "One" rises):
 *    The Logo Icon (gold squircle with Zap) rises up ABOVE the text AuditOne!
 *
 * 6. Quick Zoom-Out Out-Animation:
 *    When prerequisites succeed and sequence completes, all components execute a quick,
 *    coordinated zoom-out scale animation at once into the perfectly loaded app.
 */
export function SplashScreen({
  onComplete,
  isReady: propIsReady,
  subtitle = "Auditing & Accounting ERP",
}: SplashScreenProps) {
  const [stage, setStage] = useState<"center" | "moved">("center");
  const [showTopElements, setShowTopElements] = useState(false);
  const [showAudit, setShowAudit] = useState(false);
  const [showOne, setShowOne] = useState(false);
  const [showLogo, setShowLogo] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [progress, setProgress] = useState(0);

  // Store readiness state (both auth resolved and initial Supabase data loaded)
  const [storeReady, setStoreReady] = useState(() => pmsStore.isReady());

  useEffect(() => {
    return pmsStore.subscribe(() => {
      setStoreReady(pmsStore.isReady());
    });
  }, []);

  const isAppReady = propIsReady !== undefined ? (propIsReady && storeReady) : storeReady;
  const isAppReadyRef = useRef(isAppReady);
  isAppReadyRef.current = isAppReady;

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const completedTriggeredRef = useRef(false);

  useEffect(() => {
    // 1. At 3.0s: Smooth movement of "FLARENET COMPANY" downwards
    const timerMove = setTimeout(() => {
      setStage("moved");
      setShowTopElements(true);
    }, 3000);

    // 2. At 4.0s: "Audit" appears prominently
    const timerAudit = setTimeout(() => {
      setShowAudit(true);
    }, 4000);

    // 3. At 5.0s: "One" rises up next to "Audit"
    const timerOne = setTimeout(() => {
      setShowOne(true);
    }, 5000);

    // 4. At 6.0s (exactly 1s after "One" rises):
    // Logo Icon rises up ABOVE the text AuditOne!
    const timerLogo = setTimeout(() => {
      setShowLogo(true);
    }, 6000);

    // Dynamic progress tracker synchronized with API success
    const startTime = performance.now();
    let animId: number;
    let finishStartTime: number | null = null;
    let initialReadyProgress = 0;

    const tick = () => {
      const now = performance.now();
      const elapsed = now - startTime;
      const ready = isAppReadyRef.current;

      if (!ready) {
        // App / Auth APIs are still loading in background.
        // Smoothly approach 90% over 6.5 seconds, then hold at 90% without completing
        const targetHoldingProgress = Math.min(90, (elapsed / 6500) * 90);
        setProgress(targetHoldingProgress);
        animId = requestAnimationFrame(tick);
      } else {
        // App and Auth APIs have responded successfully!
        // Guarantee the minimum visual branding choreography (at least 6.5s so Logo above AuditOne is visible)
        if (elapsed < 6500) {
          const normalProgress = (elapsed / 6500) * 90;
          setProgress(normalProgress);
          animId = requestAnimationFrame(tick);
        } else {
          // Both branding timeline (>=6.5s) and API prerequisites are ready!
          if (finishStartTime === null) {
            finishStartTime = now;
            initialReadyProgress = Math.max(90, progress);
          }

          const finishElapsed = now - finishStartTime;
          const finishDuration = 400; // 400ms sweep from 90% to 100%
          const pct = Math.min(1, finishElapsed / finishDuration);
          const currentVal = initialReadyProgress + (100 - initialReadyProgress) * pct;
          setProgress(currentVal);

          if (pct < 1) {
            animId = requestAnimationFrame(tick);
          } else {
            // Reached 100% and app is loaded perfectly!
            if (!completedTriggeredRef.current) {
              completedTriggeredRef.current = true;
              // Trigger cinematic Zoom In and Scale Up of all components at the same time
              setIsFadingOut(true);
              setTimeout(() => {
                onCompleteRef.current?.();
              }, 480);
            }
          }
        }
      }
    };

    animId = requestAnimationFrame(tick);

    return () => {
      clearTimeout(timerMove);
      clearTimeout(timerAudit);
      clearTimeout(timerOne);
      clearTimeout(timerLogo);
      cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <div
      className={cn(
        "fixed inset-0 z-[99999] flex flex-col items-center justify-center overflow-hidden select-none bg-[#080918] transition-all duration-500 ease-out",
        isFadingOut ? "opacity-0 pointer-events-none scale-105" : "opacity-100 scale-100"
      )}
      style={{
        background: "radial-gradient(circle at 50% 50%, #15163d 0%, #0c0d24 55%, #060712 100%)",
        transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
      }}
      aria-label="AuditOne Loading Screen"
    >
      {/* Brand royal navy and gold ambient luxury aura — expands and scales up outward */}
      <div
        className={cn(
          "absolute w-[560px] h-[560px] rounded-full pointer-events-none -translate-x-1/2 -translate-y-1/2 left-1/2 top-1/2 transition-all duration-600 ease-out",
          isFadingOut ? "scale-[1.65] opacity-0" : "scale-100 opacity-100"
        )}
        style={{
          background: "radial-gradient(circle, rgba(39, 39, 105, 0.45) 0%, rgba(22, 166, 161, 0.22) 40%, transparent 72%)",
          filter: "blur(75px)",
          transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      />

      {/* Main Lockup Container — Zoom In & Scale Up simultaneously on exit */}
      <div
        className={cn(
          "relative flex flex-col items-center justify-center w-full max-w-md px-4 transition-all duration-500 ease-out",
          isFadingOut
            ? "scale-[1.32] opacity-0 -translate-y-2"
            : "scale-100 opacity-100 translate-y-0"
        )}
        style={{
          transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        {/* 1. App Logo Icon: Rises up ABOVE the Text AuditOne after 1sec on One rising (at 6.0s) */}
        <div
          className={cn(
            "transition-all duration-800 ease-out mb-4",
            showLogo
              ? "opacity-100 scale-100 translate-y-0"
              : "opacity-0 scale-75 translate-y-8 pointer-events-none"
          )}
          style={{
            transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        >
          <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-[20px] sm:rounded-[22px] bg-gradient-to-br from-[#5EEAD4] via-[#16A6A1] to-[#0F766E] text-white shadow-[0_0_35px_rgba(22,166,161,0.55)]">
            <Zap className="h-7 w-7 sm:h-8 sm:w-8 fill-white text-white drop-shadow-sm" />
          </div>
        </div>

        {/* 2. App Name: "Audit" (White, at 4s) + "One" (Financial Teal #2DD4BF rising up at 5s) */}
        <div
          className={cn(
            "flex items-baseline justify-center whitespace-nowrap mb-1 transition-all duration-700 ease-out",
            showTopElements ? "opacity-100" : "opacity-0 pointer-events-none"
          )}
        >
          {/* Audit - appears at 4s */}
          <span
            className={cn(
              "font-extrabold tracking-tight text-3xl sm:text-4xl md:text-[40px] text-white transition-all duration-700 ease-out inline-block select-none",
              showAudit
                ? "opacity-100 translate-y-0 scale-100"
                : "opacity-0 translate-y-3 scale-95"
            )}
            style={{
              textShadow: "0 2px 20px rgba(255, 255, 255, 0.2)",
            }}
          >
            Audit
          </span>

          {/* One - rises up next to Audit at 5s */}
          <div className="overflow-hidden inline-flex items-baseline ml-0.5">
            <span
              className={cn(
                "font-extrabold tracking-tight text-3xl sm:text-4xl md:text-[40px] text-[#2DD4BF] inline-block transition-all duration-800 select-none",
                showOne
                  ? "translate-y-0 opacity-100"
                  : "translate-y-[120%] opacity-0"
              )}
              style={{
                textShadow: "0 0 24px rgba(45, 212, 191, 0.6)",
                transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
              }}
            >
              One
            </span>
          </div>
        </div>

        {/* 3. Subtitle in Brand Muted Tint */}
        <p
          className={cn(
            "text-xs sm:text-sm font-normal text-[#9E9CBF] tracking-normal mb-6 transition-all duration-700 ease-out select-none",
            showTopElements ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1 pointer-events-none"
          )}
        >
          {subtitle}
        </p>

        {/* 4. Sleek Financial Teal Progress Bar */}
        <div
          className={cn(
            "w-[240px] sm:w-[280px] h-[4.5px] bg-[#161738] rounded-full overflow-hidden mb-6 transition-all duration-700 ease-out relative",
            showTopElements ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1 pointer-events-none"
          )}
        >
          <div
            className="h-full bg-gradient-to-r from-[#16A6A1] to-[#2DD4BF] rounded-full transition-all duration-75 ease-linear shadow-[0_0_14px_rgba(45,212,191,0.7)]"
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>

        {/* 5. "POWERED BY FLARENET COMPANY"
            - During 0s - 3s: Centered in the screen in Financial Teal (#2DD4BF)
            - At 3s: Smoothly translates down into this exact bottom slot
        */}
        <div
          className="flex items-center justify-center whitespace-nowrap select-none transition-all duration-1000"
          style={{
            transform: stage === "center"
              ? "translateY(-108px)"
              : "translateY(0px)",
            transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        >
          {/* "POWERED BY" prefix - appears smoothly when moving */}
          <span
            className={cn(
              "font-semibold tracking-[0.2em] text-[#8E8CB8] uppercase transition-all duration-700 ease-out inline-flex items-center",
              stage === "center"
                ? "opacity-0 -translate-x-3 max-w-0 mr-0 overflow-hidden pointer-events-none text-base"
                : "opacity-100 translate-x-0 mr-1.5 max-w-[140px] text-[10px] sm:text-[11.5px]"
            )}
          >
            POWERED BY
          </span>

          {/* "FLARENET COMPANY" in signature Financial Teal / Electric Cyan (#2DD4BF) */}
          <span
            className={cn(
              "font-extrabold uppercase transition-all duration-1000 inline-block text-[#2DD4BF]",
              stage === "center"
                ? "text-2xl sm:text-3xl md:text-4xl tracking-[0.18em]"
                : "text-[11px] sm:text-[12.5px] tracking-[0.18em]"
            )}
            style={{
              textShadow: stage === "center"
                ? "0 0 25px rgba(45, 212, 191, 0.6), 0 0 50px rgba(22, 166, 161, 0.35)"
                : "0 0 10px rgba(45, 212, 191, 0.4)",
              transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          >
            FLARENET COMPANY
          </span>
        </div>
      </div>
    </div>
  );
}
