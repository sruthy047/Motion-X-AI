import { useRef } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Loader2,
  Play,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type { AppMode, AppSettings, TrackedPose } from '../types';
import type { CameraStatus } from '../hooks/useWebcam';
import type { ModelStatus } from '../hooks/usePoseDetection';
import { CameraArena } from './CameraArena';

interface CalibrationScreenProps {
  mode: AppMode;
  subtitle: string;
  settings: AppSettings;
  cameraStatus: CameraStatus;
  cameraError: string | null;
  modelStatus: ModelStatus;
  modelError: string | null;
  backendName: string;
  bindVideoElement: (node: HTMLVideoElement | null) => void;
  poseRef: React.MutableRefObject<TrackedPose>;
  telemetry: {
    fps: number;
    confidence: number;
    detected: boolean;
    visibleCount: number;
    fullBodyVisible: boolean;
    torsoVisible: boolean;
    lightingQuality: 'good' | 'dim' | 'bright';
  };
  onEnableCamera: () => void;
  onStartSession: () => void;
  onBack: () => void;
}

export function CalibrationScreen({
  mode,
  subtitle,
  settings,
  cameraStatus,
  cameraError,
  modelStatus,
  modelError,
  backendName,
  bindVideoElement,
  poseRef,
  telemetry,
  onEnableCamera,
  onStartSession,
  onBack,
}: CalibrationScreenProps) {
  const canvasSizeRef = useRef({ width: 960, height: 540 });
  const cameraActive = cameraStatus === 'active';
  const modelReady = modelStatus === 'ready';
  const readyToStart = cameraActive && modelReady && telemetry.torsoVisible;

  const title =
    mode === 'free'
      ? 'Free Mode'
      : mode === 'challenge30'
        ? '30-Second Challenge'
        : 'Workout Routine';

  const lightingText =
    telemetry.lightingQuality === 'dim'
      ? 'Room looks dim — add front light'
      : telemetry.lightingQuality === 'bright'
        ? 'Strong backlight — face light source'
        : 'Balanced lighting';

  const errorBanner = cameraError || modelError;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="secondary-button inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>

        <div className="text-right">
          <div className="text-xs text-[#98ACC0]">
            Camera Calibration · {subtitle}
          </div>
          <h1 className="font-display text-3xl font-bold text-[#ECF6FA] sm:text-4xl">
            {title}
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <CameraArena
            bindVideoElement={bindVideoElement}
            poseRef={poseRef}
            canvasSizeRef={canvasSizeRef}
            mirrored={settings.mirrored}
            confidenceThreshold={settings.confidenceThreshold}
            showSkeleton={true}
            reducedMotion={settings.reducedMotion}
            trackingActive={telemetry.detected}
            cameraActive={cameraActive}
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B1220]/80 px-4 py-3 text-xs text-[#98ACC0]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#00FFD5]" />
              <span>
                Clear comfortable floor space around you. Move smoothly and pause anytime. Webcam frames stay locally in your browser.
              </span>
            </div>
            {backendName && (
              <span className="font-telemetry text-[#98ACC0]">
                Backend: {backendName}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-5 lg:col-span-4">
          <div className="glass-panel rounded-2xl p-6">
            <h2 className="font-display text-2xl font-bold text-[#ECF6FA]">
              Readiness Check
            </h2>
            <p className="mt-1 text-xs text-[#98ACC0]">
              Step back 5–8 feet so your shoulders, arms, and knees are cleanly framed for best exercise recognition.
            </p>

            {errorBanner && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#FF4D6D]/35 bg-[#FF4D6D]/10 p-3 text-xs text-[#FFD6DE]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF4D6D]" />
                <span>{errorBanner}</span>
              </div>
            )}

            <div className="mt-5 flex flex-col gap-3.5 text-sm">
              <StatusRow
                label="Camera permission"
                value={
                  cameraStatus === 'active'
                    ? 'Active'
                    : cameraStatus === 'requesting'
                      ? 'Requesting...'
                      : cameraStatus === 'denied'
                        ? 'Denied'
                        : 'Not enabled'
                }
                ok={cameraActive}
              />
              <StatusRow
                label="MoveNet Lightning"
                value={
                  modelStatus === 'ready'
                    ? 'Loaded'
                    : modelStatus === 'loading'
                      ? 'Loading...'
                      : modelStatus === 'error'
                        ? 'Error'
                        : 'Waiting'
                }
                ok={modelReady}
              />
              <StatusRow
                label="Body visibility"
                value={
                  telemetry.fullBodyVisible
                    ? 'Full body ready'
                    : telemetry.torsoVisible
                      ? 'Upper body ready'
                      : 'Step into view'
                }
                ok={telemetry.torsoVisible}
              />

              <div className="flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#98ACC0]">
                  <Sun className="h-3.5 w-3.5" /> Lighting
                </span>
                <span
                  className={
                    telemetry.lightingQuality === 'good'
                      ? 'font-medium text-[#00FFD5]'
                      : 'font-medium text-[#FFB020]'
                  }
                >
                  {cameraActive ? lightingText : 'Waiting for camera'}
                </span>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-[#98ACC0]">Tracking confidence</span>
                  <span className="font-telemetry text-[#ECF6FA]">
                    {telemetry.confidence}% · {telemetry.visibleCount}/17 joints
                  </span>
                </div>
                <div className="stat-bar-track h-2">
                  <div
                    className="stat-bar-fill h-full w-full"
                    style={{
                      transform: `scaleX(${Math.min(1, telemetry.confidence / 100)})`,
                    }}
                  />
                </div>
              </div>
            </div>

            {!cameraActive && (
              <button
                type="button"
                onClick={onEnableCamera}
                disabled={cameraStatus === 'requesting'}
                className="teal-button mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm"
              >
                {cameraStatus === 'requesting' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Requesting Camera...</span>
                  </>
                ) : (
                  <>
                    <Camera className="h-4 w-4" />
                    <span>Enable Camera</span>
                  </>
                )}
              </button>
            )}

            {cameraActive && modelStatus === 'loading' && (
              <div className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-[#00FFD5]/25 bg-[#00FFD5]/10 px-4 py-3 text-xs text-[#00FFD5]">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading MoveNet WebGL model...</span>
              </div>
            )}

            {cameraActive && modelReady && (
              <button
                type="button"
                onClick={onStartSession}
                className="teal-button mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm"
              >
                <Play className="h-4 w-4" />
                <span>
                  {readyToStart ? 'Ready — Start Workout' : 'Start Anyway'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusRow({
  label,
  value,
  ok,
}: {
  label: string;
  value: string;
  ok: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-2 text-xs">
      <span className="text-[#98ACC0]">{label}</span>
      <span
        className={`inline-flex items-center gap-1.5 font-medium ${
          ok ? 'text-[#00FFD5]' : 'text-[#ECF6FA]'
        }`}
      >
        {ok && <CheckCircle2 className="h-3.5 w-3.5" />}
        {value}
      </span>
    </div>
  );
}
