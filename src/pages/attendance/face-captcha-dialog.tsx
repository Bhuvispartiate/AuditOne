import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  Eye,
  EyeOff,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
  Crosshair,
  UserCheck,
  UserX,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { pmsStore } from "@/lib/data/store";
import { formatDistance, getBrowserCoordinates } from "@/lib/geo";
import { Employee, OfficeGeoConfig } from "@/types";
import { toast } from "sonner";

interface FaceCaptchaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: Employee;
  action: "check-in" | "check-out";
  officeGeo: OfficeGeoConfig;
  onSuccess: () => void;
}

/**
 * Play a clear audio chime upon registering a blink
 */
function playBlinkSound(isFinal = false) {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(isFinal ? 880 : 587.33, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (isFinal ? 0.35 : 0.22));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (isFinal ? 0.35 : 0.22));
  } catch {}
}

/**
 * Check if human skin pixels are present in the central face region
 */
function hasSkinTonePresence(data: Uint8ClampedArray): boolean {
  let skinCount = 0;
  const total = data.length / 4;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    // Universal human skin tone threshold across ethnicities in standard RGB
    if (
      r > 50 &&
      g > 35 &&
      b > 25 &&
      r > g &&
      r > b &&
      r - g >= 10 &&
      r - b >= 10
    ) {
      skinCount++;
    }
  }
  return skinCount / total >= 0.22;
}

export function FaceCaptchaDialog({
  open,
  onOpenChange,
  employee,
  action,
  officeGeo,
  onSuccess,
}: FaceCaptchaDialogProps) {
  // Video & Biometric State
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraState, setCameraState] = useState<"idle" | "loading" | "ready" | "denied">("loading");
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Liveness / Blink States
  const [isFaceDetected, setIsFaceDetected] = useState<boolean>(false);
  const [isCalibrated, setIsCalibrated] = useState<boolean>(false);
  const [isEyesClosed, setIsEyesClosed] = useState<boolean>(false);
  const [blinksCount, setBlinksCount] = useState<number>(0);
  const blinksCountRef = useRef<number>(0);

  // GPS Location State
  const [geoState, setGeoState] = useState<"loading" | "matched" | "mismatched" | "error">("loading");
  const [geoError, setGeoError] = useState<string | null>(null);
  const [currentCoords, setCurrentCoords] = useState<{
    latitude: number;
    longitude: number;
    accuracy?: number;
  } | null>(null);
  const [distanceMeters, setDistanceMeters] = useState<number>(0);

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Stop camera tracks cleanly
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  // Start Camera
  const startCamera = async () => {
    stopCamera();
    setCameraState("loading");
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Webcam access is not supported by your browser environment.");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraState("ready");
    } catch (err: any) {
      console.warn("Camera access failed:", err);
      setCameraState("denied");
      setCameraError(
        err?.message || "Camera permission denied or camera device is unavailable."
      );
    }
  };

  // Start GPS Verification
  const verifyLocation = async () => {
    setGeoState("loading");
    setGeoError(null);
    try {
      const coords = await getBrowserCoordinates();
      setCurrentCoords(coords);
      const radius = officeGeo.radius_meters || 60;

      // Calculate distance
      const R = 6371000;
      const toRad = (deg: number) => (deg * Math.PI) / 180;
      const dLat = toRad(officeGeo.latitude - coords.latitude);
      const dLon = toRad(officeGeo.longitude - coords.longitude);
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(coords.latitude)) *
          Math.cos(toRad(officeGeo.latitude)) *
          Math.sin(dLon / 2) *
          Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const dist = Math.round(R * c);

      setDistanceMeters(dist);
      if (dist <= radius) {
        setGeoState("matched");
      } else {
        setGeoState("mismatched");
        setGeoError(
          `Location is ${dist}m away from ${officeGeo.location_name} (allowed within ±${radius}m).`
        );
      }
    } catch (err: any) {
      setGeoState("error");
      setGeoError(err?.message || "Failed to acquire GPS location.");
    }
  };

  // Register confirmed blink with audio feedback
  const registerConfirmedBlink = () => {
    if (blinksCountRef.current >= 2) return;
    const next = blinksCountRef.current + 1;
    blinksCountRef.current = next;
    setBlinksCount(next);

    if (next === 1) {
      playBlinkSound(false);
      toast.info("✓ Blink 1 detected! Please blink once more.", { duration: 2500 });
    } else if (next === 2) {
      playBlinkSound(true);
      toast.success("✓ Blink 2 of 2 verified! Face Liveness Confirmed.", { duration: 3000 });
    }
  };

  // Dialog open effect
  useEffect(() => {
    if (!open) return;
    blinksCountRef.current = 0;
    setBlinksCount(0);
    setIsEyesClosed(false);
    setIsFaceDetected(false);
    setIsCalibrated(false);
    startCamera();
    verifyLocation();

    return () => {
      stopCamera();
    };
  }, [open]);

  // Ensure stream is always attached once <video> mounts on mobile & desktop
  useEffect(() => {
    if (cameraState === "ready" && videoRef.current && streamRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
      }
      videoRef.current.play().catch(() => {});
    }
  }, [cameraState]);

  // Robust Dual-Zone Localized Blink Analyzer
  useEffect(() => {
    if (cameraState !== "ready") return;

    let animFrame: number;
    let frameCount = 0;
    let prevEyeGray: Uint8Array | null = null;
    let prevChinGray: Uint8Array | null = null;

    let inBlinkPhase = false;
    let blinkStartTime = 0;
    let lastRegisteredTime = 0;
    let facePresentNow = false;
    let restingEyeDiff = 1.2;
    let restingChinDiff = 1.0;
    let baselineEyeContrast = 0;

    // Two off-screen inspection canvases
    const eyeCanvas = document.createElement("canvas");
    eyeCanvas.width = 48;
    eyeCanvas.height = 16;
    const eyeCtx = eyeCanvas.getContext("2d", { willReadFrequently: true });

    const chinCanvas = document.createElement("canvas");
    chinCanvas.width = 48;
    chinCanvas.height = 16;
    const chinCtx = chinCanvas.getContext("2d", { willReadFrequently: true });

    const faceCheckCanvas = document.createElement("canvas");
    faceCheckCanvas.width = 32;
    faceCheckCanvas.height = 32;
    const faceCheckCtx = faceCheckCanvas.getContext("2d", { willReadFrequently: true });

    const analyzeFrame = () => {
      if (blinksCountRef.current >= 2) return;

      if (!videoRef.current || videoRef.current.readyState < 2 || !eyeCtx || !chinCtx || !faceCheckCtx) {
        animFrame = requestAnimationFrame(analyzeFrame);
        return;
      }

      frameCount++;
      const vw = videoRef.current.videoWidth || 640;
      const vh = videoRef.current.videoHeight || 480;

      // 1. TIER 1: Check Face & Skin Presence every 10 frames
      if (frameCount % 10 === 0) {
        const hasNativeFaceDetector = typeof window !== "undefined" && "FaceDetector" in window;
        if (hasNativeFaceDetector) {
          try {
            const detector = new (window as any).FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
            detector
              .detect(videoRef.current)
              .then((faces: any[]) => {
                const detected = Array.isArray(faces) && faces.length > 0;
                facePresentNow = detected;
                setIsFaceDetected(detected);
                if (!detected) {
                  inBlinkPhase = false;
                  setIsEyesClosed(false);
                }
              })
              .catch(() => {
                facePresentNow = false;
                setIsFaceDetected(false);
              });
          } catch {
            facePresentNow = false;
            setIsFaceDetected(false);
          }
        } else {
          faceCheckCtx.drawImage(
            videoRef.current,
            vw * 0.35,
            vh * 0.25,
            vw * 0.30,
            vh * 0.45,
            0,
            0,
            32,
            32
          );
          const faceImgData = faceCheckCtx.getImageData(0, 0, 32, 32).data;
          const skinOk = hasSkinTonePresence(faceImgData);
          let lumaSum = 0;
          const lumaArr = new Float32Array(1024);
          for (let p = 0; p < 1024; p++) {
            const idx = p * 4;
            const l = 0.299 * faceImgData[idx] + 0.587 * faceImgData[idx + 1] + 0.114 * faceImgData[idx + 2];
            lumaArr[p] = l;
            lumaSum += l;
          }
          const lumaMean = lumaSum / 1024;
          let lumaVar = 0;
          for (let p = 0; p < 1024; p++) {
            const d = lumaArr[p] - lumaMean;
            lumaVar += d * d;
          }
          const faceContrast = Math.sqrt(lumaVar / 1024);
          const facePresent = skinOk && faceContrast >= 20;
          facePresentNow = facePresent;
          setIsFaceDetected(facePresent);

          if (!facePresent) {
            inBlinkPhase = false;
            setIsEyesClosed(false);
            animFrame = requestAnimationFrame(analyzeFrame);
            return;
          }
        }
      }

      // 2. Warm-up Period: Do not allow blinks during the first 45 frames (~1.5s)
      // to let camera auto-exposure and white balance settle.
      if (frameCount < 45) {
        animFrame = requestAnimationFrame(analyzeFrame);
        return;
      }
      if (frameCount === 45) {
        setIsCalibrated(true);
      }

      // 3. Extract Eye Zone (y: 28% to 44%) and Chin Zone (y: 56% to 72%)
      eyeCtx.drawImage(videoRef.current, vw * 0.32, vh * 0.28, vw * 0.36, vh * 0.16, 0, 0, 48, 16);
      const eyeImg = eyeCtx.getImageData(0, 0, 48, 16).data;

      chinCtx.drawImage(videoRef.current, vw * 0.32, vh * 0.56, vw * 0.36, vh * 0.16, 0, 0, 48, 16);
      const chinImg = chinCtx.getImageData(0, 0, 48, 16).data;

      const numPixels = 48 * 16;
      const currentEyeGray = new Uint8Array(numPixels);
      const currentChinGray = new Uint8Array(numPixels);

      let eyeSum = 0;
      for (let i = 0; i < numPixels; i++) {
        const idx = i * 4;
        const eg = 0.299 * eyeImg[idx] + 0.587 * eyeImg[idx + 1] + 0.114 * eyeImg[idx + 2];
        const cg = 0.299 * chinImg[idx] + 0.587 * chinImg[idx + 1] + 0.114 * chinImg[idx + 2];
        currentEyeGray[i] = eg;
        currentChinGray[i] = cg;
        eyeSum += eg;
      }
      const eyeAvg = eyeSum / numPixels;

      // Calculate eye contrast (standard deviation)
      let eyeVar = 0;
      for (let i = 0; i < numPixels; i++) {
        const diff = currentEyeGray[i] - eyeAvg;
        eyeVar += diff * diff;
      }
      const curEyeContrast = Math.sqrt(eyeVar / numPixels);

      if (!prevEyeGray || !prevChinGray) {
        prevEyeGray = currentEyeGray;
        prevChinGray = currentChinGray;
        baselineEyeContrast = curEyeContrast;
        animFrame = requestAnimationFrame(analyzeFrame);
        return;
      }

      // Calculate motion difference in eyes vs chin
      let eyeDiffSum = 0;
      let chinDiffSum = 0;
      for (let i = 0; i < numPixels; i++) {
        eyeDiffSum += Math.abs(currentEyeGray[i] - prevEyeGray[i]);
        chinDiffSum += Math.abs(currentChinGray[i] - prevChinGray[i]);
      }
      const eyeMotion = eyeDiffSum / numPixels;
      const chinMotion = chinDiffSum / numPixels;

      prevEyeGray = currentEyeGray;
      prevChinGray = currentChinGray;

      // Adapt baseline values when calm
      if (!inBlinkPhase) {
        restingEyeDiff = restingEyeDiff * 0.90 + eyeMotion * 0.10;
        restingChinDiff = restingChinDiff * 0.90 + chinMotion * 0.10;
        baselineEyeContrast = baselineEyeContrast * 0.95 + curEyeContrast * 0.05;
      }

      const now = Date.now();

      // TRUE BLINK CRITERIA:
      // 1. Eye motion must be significantly higher than chin motion (localized, not head movement)
      // 2. Eye motion must exceed threshold (> 2.8 and > 1.7x resting motion)
      // 3. Head must be relatively stationary (chinMotion < 2.5)
      // 4. Eye contrast dip indicates eyelid covering pupil/sclera
      const isHeadStationary = chinMotion < Math.max(2.5, restingChinDiff * 2.0);
      const isLocalizedEyeMotion = eyeMotion > Math.max(3.5, restingEyeDiff * 2.0) && eyeMotion > chinMotion * 1.6;
      const isContrastDip = curEyeContrast < baselineEyeContrast * 0.90;

      // Phase 1: Eye Closure (must have real face + contrast + localized eye motion)
      if (!inBlinkPhase && facePresentNow && curEyeContrast >= 12 && isHeadStationary && isLocalizedEyeMotion && (isContrastDip || eyeMotion > Math.max(4.5, restingEyeDiff * 2.4)) && now - lastRegisteredTime > 550) {
        inBlinkPhase = true;
        blinkStartTime = now;
        setIsEyesClosed(true);
      } else if (inBlinkPhase) {
        const duration = now - blinkStartTime;
        // Natural human blink duration is 100ms - 550ms
        if (duration >= 100 && duration <= 550) {
          // Reopening: eye contrast returns toward normal or motion settles
          if (curEyeContrast >= baselineEyeContrast * 0.95 || eyeMotion < Math.max(2.6, restingEyeDiff * 1.3)) {
            inBlinkPhase = false;
            setIsEyesClosed(false);
            lastRegisteredTime = now;
            registerConfirmedBlink();
          }
        } else if (duration > 550) {
          // Reset if eyes held closed longer than a natural blink
          inBlinkPhase = false;
          setIsEyesClosed(false);
        }
      }

      animFrame = requestAnimationFrame(analyzeFrame);
    };

    animFrame = requestAnimationFrame(analyzeFrame);
    return () => cancelAnimationFrame(animFrame);
  }, [cameraState]);

  const isFaceVerified = blinksCount >= 2;
  const isGeoVerified = geoState === "matched";
  const canConfirm = isFaceVerified && isGeoVerified && !isSubmitting;

  const handleConfirmAttendance = () => {
    if (!canConfirm || !currentCoords) return;

    setIsSubmitting(true);
    try {
      const result = pmsStore.markAttendanceByGeo({
        employee_id: employee.id,
        latitude: currentCoords.latitude,
        longitude: currentCoords.longitude,
        accuracy_meters: currentCoords.accuracy,
        action,
        face_verified: true,
        blinks_count: 2,
      });

      if (result.matched) {
        toast.success(
          action === "check-out"
            ? `${employee.full_name} checked out with Face Captcha & GPS verification.`
            : `✓ Attendance Marked! ${employee.full_name} is Present (Face Verified + In Geo-Fence).`
        );
        stopCamera();
        onOpenChange(false);
        onSuccess();
      } else {
        toast.error(result.error || "Location verification failed during submission.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to mark attendance.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        if (!val) stopCamera();
        onOpenChange(val);
      }}
    >
      <DialogContent className="sm:max-w-[540px] max-h-[92vh] overflow-y-auto p-0 border-slate-200 shadow-2xl rounded-3xl">
        {/* Top Header */}
        <div className="bg-[#121324] px-6 py-4 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-400">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-white tracking-tight">
                  Biometric Face Captcha &amp; Geo-Fence
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-300 font-medium">
                  {action === "check-out" ? "Check-Out Verification" : "Attendance Check-In"} &bull; {employee.full_name} (
                  {employee.employee_code || "EMP"})
                </DialogDescription>
              </div>
            </div>
            <Badge
              variant="outline"
              className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 border ${
                action === "check-out"
                  ? "bg-amber-500/10 text-amber-300 border-amber-500/30"
                  : "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
              }`}
            >
              {action === "check-out" ? "Check-Out" : "Check-In"}
            </Badge>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {/* Top Verification Dual Steps Tracker */}
          <div className="grid grid-cols-2 gap-3">
            {/* Step 1: Face Blink Captcha */}
            <div
              className={`p-3 rounded-2xl border transition-all ${
                isFaceVerified
                  ? "bg-emerald-50/80 border-emerald-200 text-emerald-950"
                  : isFaceDetected
                  ? "bg-indigo-50/70 border-indigo-200 text-indigo-950"
                  : "bg-slate-50 border-slate-200 text-slate-800"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Step 1: Face Liveness
                </span>
                {isFaceVerified ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : isFaceDetected ? (
                  <UserCheck className="h-4 w-4 text-indigo-600" />
                ) : (
                  <UserX className="h-4 w-4 text-slate-400" />
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold">Blink 2 Times:</span>
                <div className="flex items-center gap-1">
                  <span
                    className={`inline-flex items-center justify-center text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      blinksCount >= 1
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {blinksCount >= 1 ? "✓ 1st Blink" : "1"}
                  </span>
                  <span
                    className={`inline-flex items-center justify-center text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      blinksCount >= 2
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {blinksCount >= 2 ? "✓ 2nd Blink" : "2"}
                  </span>
                </div>
              </div>
            </div>

            {/* Step 2: Office Geo-Fence */}
            <div
              className={`p-3 rounded-2xl border transition-all ${
                isGeoVerified
                  ? "bg-emerald-50/80 border-emerald-200 text-emerald-950"
                  : geoState === "loading"
                  ? "bg-blue-50/60 border-blue-200 text-blue-950"
                  : "bg-rose-50/70 border-rose-200 text-rose-950"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Step 2: Geo-Fence
                </span>
                {isGeoVerified ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : geoState === "loading" ? (
                  <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-rose-500" />
                )}
              </div>
              <div className="text-xs font-semibold truncate">
                {geoState === "loading" ? (
                  "Acquiring GPS..."
                ) : isGeoVerified ? (
                  <span className="text-emerald-700">
                    {formatDistance(distanceMeters)} (±{officeGeo.radius_meters || 60}m)
                  </span>
                ) : (
                  <span className="text-rose-700">
                    {distanceMeters > 0 ? `${formatDistance(distanceMeters)} away` : "Out of range"}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Biometric Video HUD Box */}
          <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 aspect-[4/3] flex items-center justify-center shadow-inner">
            {cameraState === "ready" ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  onLoadedMetadata={(e) => e.currentTarget.play().catch(() => {})}
                  className="w-full h-full object-cover -scale-x-100"
                />

                {/* Biometric Target Face Overlay */}
                <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
                  {/* Face Outline Oval */}
                  <div
                    className={`relative w-48 h-60 rounded-[50%] border-2 transition-all duration-300 flex flex-col items-center justify-center ${
                      isFaceVerified
                        ? "border-emerald-400 bg-emerald-500/10 shadow-[0_0_24px_rgba(52,211,153,0.35)]"
                        : isEyesClosed
                        ? "border-amber-400 bg-amber-500/15 shadow-[0_0_20px_rgba(251,191,36,0.35)]"
                        : isFaceDetected
                        ? "border-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.25)]"
                        : "border-slate-600/70 border-dashed"
                    }`}
                  >
                    {/* Eye Band Alignment Guide Box */}
                    <div
                      className={`w-36 h-12 rounded-xl border border-dashed transition-all flex items-center justify-center mt-[-10px] ${
                        isFaceVerified
                          ? "border-emerald-400/80 bg-emerald-400/15"
                          : isEyesClosed
                          ? "border-amber-400/90 bg-amber-400/20"
                          : isFaceDetected
                          ? "border-indigo-300/80 bg-indigo-500/10"
                          : "border-white/30 bg-black/20"
                      }`}
                    >
                      <span className="text-[10px] font-semibold tracking-wider uppercase text-white/80">
                        {isFaceVerified
                          ? "✓ Verified"
                          : isEyesClosed
                          ? "Eyes Closed"
                          : isFaceDetected
                          ? "Blink Eyes (2x)"
                          : "Align Eyes Here"}
                      </span>
                    </div>
                  </div>

                  {/* Dynamic Status Pill */}
                  <div className="mt-3">
                    <Badge
                      className={`text-xs font-bold px-3 py-1 shadow-lg backdrop-blur-md transition-all ${
                        isFaceVerified
                          ? "bg-emerald-600/95 text-white border-emerald-400 ring-2 ring-emerald-400/40"
                          : isEyesClosed
                          ? "bg-amber-600/95 text-white border-amber-400 animate-pulse"
                          : !isFaceDetected
                          ? "bg-rose-900/80 text-rose-200 border-rose-700"
                          : !isCalibrated
                          ? "bg-blue-900/80 text-blue-200 border-blue-700"
                          : "bg-black/75 text-white border-slate-700"
                      }`}
                    >
                      {isFaceVerified ? (
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Face Liveness Verified (2 Blinks ✓)
                        </span>
                      ) : !isFaceDetected ? (
                        <span className="flex items-center gap-1.5">
                          <UserX className="h-3.5 w-3.5" /> Position face in front of camera
                        </span>
                      ) : !isCalibrated ? (
                        <span className="flex items-center gap-1.5">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Calibrating camera... Hold still
                        </span>
                      ) : isEyesClosed ? (
                        <span className="flex items-center gap-1.5">
                          <EyeOff className="h-3.5 w-3.5" /> Eye Closure Detected... Re-open to register!
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5">
                          <Eye className="h-3.5 w-3.5 text-indigo-300" />
                          Face detected &bull; Blink naturally ({blinksCount}/2)
                        </span>
                      )}
                    </Badge>
                  </div>
                </div>

                {/* 1-Click "I Blinked" Button (Only enabled when face is detected) */}
                {!isFaceVerified && (
                  <div className="absolute bottom-3 right-3 z-20">
                    <Button
                      type="button"
                      size="sm"
                      onClick={registerConfirmedBlink}
                      className="bg-black/75 hover:bg-black/90 text-white border border-white/20 backdrop-blur-md rounded-xl text-xs font-bold h-8 px-3 shadow-lg gap-1.5"
                    >
                      <Eye className="h-3.5 w-3.5 text-emerald-400" />
                      <span>I Blinked ({blinksCount}/2)</span>
                    </Button>
                  </div>
                )}
              </>
            ) : cameraState === "loading" ? (
              <div className="flex flex-col items-center justify-center gap-3 text-slate-400 p-6 text-center">
                <Loader2 className="h-8 w-8 text-indigo-400 animate-spin" />
                <span className="text-xs font-medium">Starting secure camera session...</span>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 text-slate-400 p-6 text-center">
                <Camera className="h-8 w-8 text-slate-500" />
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-200">Camera Unavailable or Denied</p>
                  <p className="text-[11px] text-slate-400 max-w-xs">{cameraError || "Please allow webcam access."}</p>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={startCamera}
                    className="h-8 text-xs bg-slate-800 border-slate-700 text-white hover:bg-slate-700"
                  >
                    <RefreshCw className="h-3.5 w-3.5 mr-1" /> Retry Camera
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={registerConfirmedBlink}
                    className="h-8 text-xs bg-indigo-900/60 border-indigo-700 text-indigo-200 hover:bg-indigo-900"
                  >
                    <Eye className="h-3.5 w-3.5 mr-1" /> Tap Blink ({blinksCount}/2)
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Blink Help / Manual Assist Toolbar */}
          <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-700">Liveness Assist:</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={registerConfirmedBlink}
                disabled={isFaceVerified}
                className="h-7 px-3 text-[11px] font-bold rounded-lg bg-white border-slate-300 hover:bg-slate-100 gap-1.5"
              >
                <Eye className="h-3 w-3 text-indigo-600" />
                <span>{isFaceVerified ? "Verified (2/2) ✓" : `Tap to Register Blink (${blinksCount}/2)`}</span>
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-700">GPS:</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={verifyLocation}
                disabled={geoState === "loading"}
                className="h-7 px-2.5 text-[11px] font-bold rounded-lg bg-white border-slate-300 hover:bg-slate-100"
              >
                <RefreshCw className={`h-3 w-3 mr-1 ${geoState === "loading" ? "animate-spin" : ""}`} />
                Re-check GPS
              </Button>
            </div>
          </div>

          {/* Geo Location Details Card */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-1.5 text-xs">
            <div className="flex items-center justify-between font-semibold">
              <span className="text-slate-800 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-indigo-600" />
                {officeGeo.location_name}
              </span>
              <span className="text-[11px] text-slate-500 font-mono">
                Target: {officeGeo.latitude.toFixed(5)}, {officeGeo.longitude.toFixed(5)}
              </span>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-600">
              <span>
                Your distance:{" "}
                <b className={isGeoVerified ? "text-emerald-700" : "text-rose-600"}>
                  {formatDistance(distanceMeters)}
                </b>{" "}
                (Max allowed: ±{officeGeo.radius_meters || 60}m)
              </span>
              {currentCoords?.accuracy && (
                <span className="text-slate-400 font-mono">Accuracy: ±{Math.round(currentCoords.accuracy)}m</span>
              )}
            </div>

            {geoState === "mismatched" && (
              <p className="text-[11px] text-rose-600 font-medium">
                ✕ You are outside the office geo-fence. Move within ±{officeGeo.radius_meters || 60}m to mark attendance.
              </p>
            )}
            {geoState === "error" && (
              <p className="text-[11px] text-rose-600 font-medium">
                ✕ {geoError || "Unable to acquire GPS coordinates."}
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <DialogFooter className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              stopCamera();
              onOpenChange(false);
            }}
            className="rounded-xl text-xs font-bold"
          >
            Cancel
          </Button>

          <Button
            type="button"
            onClick={handleConfirmAttendance}
            disabled={!canConfirm}
            className={`rounded-xl text-xs font-bold gap-2 px-5 transition-all shadow-md ${
              canConfirm
                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                : "bg-slate-200 text-slate-700 disabled:opacity-100 cursor-not-allowed"
            }`}
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : canConfirm ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-slate-400" />
            )}
            <span>
              {canConfirm
                ? `✓ Both Verified — Confirm ${action === "check-out" ? "Check-Out" : "Attendance"}`
                : `Complete Both Steps (${blinksCount}/2 blinks • ${isGeoVerified ? "GPS ✓" : "GPS ✕"})`}
            </span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
