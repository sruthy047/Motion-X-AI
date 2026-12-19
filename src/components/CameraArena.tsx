import { useEffect, useRef, useState } from 'react';
import { CameraOff, ScanLine } from 'lucide-react';
import type { TrackedPose } from '../types';
import { SkeletonOverlay } from './SkeletonOverlay';

interface CameraArenaProps {
  bindVideoElement: (node: HTMLVideoElement | null) => void;
  poseRef: React.MutableRefObject<TrackedPose>;
  canvasSizeRef: React.MutableRefObject<{ width: number; height: number }>;
  mirrored: boolean;
  confidenceThreshold: number;
  showSkeleton: boolean;
  reducedMotion: boolean;
  trackingActive: boolean;
  cameraActive: boolean;
  countdownValue?: number | null;
  paused?: boolean;
  autoPausedForTracking?: boolean;
  feedbackText?: string;
  feedbackTone?: 'teal' | 'amber' | 'rose' | 'white';
  feedbackId?: number;
  shakeKey?: number;
  children?: (size: { width: number; height: number }) => React.ReactNode;
  onResume?: () => void;
}

export function CameraArena({
  bindVideoElement,
  poseRef,
  canvasSizeRef,
  mirrored,
  confidenceThreshold,
  showSkeleton,
  reducedMotion,
  trackingActive,
  cameraActive,
  countdownValue = null,
  paused = false,
  autoPausedForTracking = false,
  feedbackText,
  feedbackTone = 'teal',
  feedbackId = 0,
  shakeKey = 0,
  children,
  onResume,
}: CameraArenaProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 960, height: 540 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(320, Math.round(rect.width));
      const h = Math.max(240, Math.round(rect.height));
      setSize({ width: w, height: h });
      canvasSizeRef.current = { width: w, height: h };
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [canvasSizeRef]);

  const toneColor =
    feedbackTone === 'amber'
      ? 'text-[#FFB020]'
      : feedbackTone === 'rose'
        ? 'text-[#FF4D6D]'
        : feedbackTone === 'white'
          ? 'text-[#ECF6FA]'
          : 'text-[#00FFD5]';

  return (
    <div
      key={shakeKey > 0 ? `shake-${shakeKey}` : 'arena-static'}
      ref={containerRef}
      className={`arena-viewport ${
        shakeKey > 0 && !reducedMotion ? 'animate-screen-shake' : ''
      }`}
    >
      {/* Live webcam video */}
      <video
        ref={bindVideoElement}
        autoPlay
        playsInline
        muted
        className={`absolute inset-0 h-full w-full object-cover opacity-85 ${
          mirrored ? 'video-mirrored' : ''
        }`}
      />

      {/* Measured contrast vignette for readable overlays */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#040812]/55 via-transparent to-[#040812]/65"
      />

      {/* Animated scanning line */}
      {!reducedMotion && <div className="arena-scanline animate-arena-scan" />}

      {/* Corner brackets */}
      <div className="arena-corner arena-corner-tl" aria-hidden="true" />
      <div className="arena-corner arena-corner-tr" aria-hidden="true" />
      <div className="arena-corner arena-corner-bl" aria-hidden="true" />
      <div className="arena-corner arena-corner-br" aria-hidden="true" />

      {/* Skeleton overlay canvas */}
      <SkeletonOverlay
        poseRef={poseRef}
        width={size.width}
        height={size.height}
        confidenceThreshold={confidenceThreshold}
        showSkeleton={showSkeleton}
        showHandTrails={true}
        reducedMotion={reducedMotion}
      />

      {/* Game-specific interactive canvas overlay */}
      <div className="absolute inset-0 z-20">{children?.(size)}</div>

      {/* Subtle top-left tracking label */}
      <div className="pointer-events-none absolute left-5 top-4 z-30 flex items-center gap-2 text-xs font-medium text-[#ECF6FA]/90">
        <ScanLine
          className={`h-3.5 w-3.5 ${
            trackingActive ? 'text-[#00FFD5]' : 'text-[#FFB020]'
          }`}
        />
        <span>
          {trackingActive ? 'AI tracking active' : 'Step into camera view'}
        </span>
      </div>

      {/* Floating event feedback */}
      {feedbackText && (
        <div
          key={feedbackId}
          className={`animate-feedback-float pointer-events-none absolute left-1/2 top-16 z-30 -translate-x-1/2 whitespace-nowrap font-display text-3xl font-bold tracking-wide drop-shadow-[0_0_20px_rgba(0,0,0,0.85)] sm:text-4xl ${toneColor}`}
        >
          {feedbackText}
        </div>
      )}

      {/* 3-second start countdown */}
      {countdownValue !== null && countdownValue >= 0 && (
        <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-[#040812]/45 backdrop-blur-[2px]">
          <div
            key={countdownValue}
            className="animate-countdown-pop flex flex-col items-center gap-2"
          >
            <div className="font-display text-8xl font-bold tracking-tight text-[#00FFD5] drop-shadow-[0_0_32px_rgba(0,255,213,0.6)] sm:text-9xl">
              {countdownValue === 0 ? 'GO' : countdownValue}
            </div>
            <div className="text-sm font-medium text-[#ECF6FA]/90">
              {countdownValue === 0
                ? 'Begin moving'
                : 'Stand back and keep both hands visible'}
            </div>
          </div>
        </div>
      )}

      {/* Camera inactive state */}
      {!cameraActive && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-[#060A12]/90 px-6 text-center">
          <CameraOff className="h-9 w-9 text-[#98ACC0]" />
          <p className="text-sm font-medium text-[#ECF6FA]">Camera feed is inactive</p>
          <p className="max-w-sm text-xs text-[#98ACC0]">
            Enable your webcam in calibration so MoveNet can track your real movements locally.
          </p>
        </div>
      )}

      {/* Pause or tracking-lost overlay */}
      {paused && countdownValue === null && cameraActive && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-[#050913]/72 px-6 text-center backdrop-blur-sm">
          <h3 className="font-display text-4xl font-bold text-[#ECF6FA]">
            {autoPausedForTracking ? 'Tracking Paused' : 'Session Paused'}
          </h3>
          <p className="max-w-md text-sm text-[#98ACC0]">
            {autoPausedForTracking
              ? 'Step back into view with clear lighting so the camera can see your shoulders and hands.'
              : 'Take a breather whenever you need. Resume when you are ready to continue.'}
          </p>
          {onResume && !autoPausedForTracking && (
            <button
              type="button"
              onClick={onResume}
              className="teal-button rounded-lg px-6 py-2.5 text-sm"
            >
              Resume Session
            </button>
          )}
        </div>
      )}
    </div>
  );
}
