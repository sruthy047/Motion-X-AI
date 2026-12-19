import { useCallback, useEffect, useRef, useState } from 'react';
import type { TrackedPose } from '../types';
import { PoseDetectionEngine } from '../engines/PoseDetectionEngine';
import { KeypointSmoother } from '../utils/keypointSmoothing';
import {
  buildTrackedPose,
  projectKeypointsToCanvas,
  sampleVideoLighting,
} from '../utils/poseNormalization';

export type ModelStatus = 'idle' | 'loading' | 'ready' | 'error';

interface UsePoseDetectionOptions {
  videoRef: React.MutableRefObject<HTMLVideoElement | null>;
  canvasSizeRef: React.MutableRefObject<{ width: number; height: number }>;
  enabled: boolean;
  mirrored: boolean;
  confidenceThreshold: number;
}

const EMPTY_POSE: TrackedPose = {
  keypoints: [],
  map: {},
  angles: {
    leftElbow: null,
    rightElbow: null,
    leftShoulder: null,
    rightShoulder: null,
    leftHip: null,
    rightHip: null,
    leftKnee: null,
    rightKnee: null,
    torsoLeanDeg: null,
  },
  avgConfidence: 0,
  visibleCount: 0,
  bodyCenter: null,
  shoulderWidth: 0.16,
  torsoHeight: 0.24,
  torsoVisible: false,
  fullBodyVisible: false,
  lightingQuality: 'good',
  detected: false,
  timestamp: 0,
};

export function usePoseDetection({
  videoRef,
  canvasSizeRef,
  enabled,
  mirrored,
  confidenceThreshold,
}: UsePoseDetectionOptions) {
  const [modelStatus, setModelStatus] = useState<ModelStatus>('idle');
  const [modelError, setModelError] = useState<string | null>(null);
  const [backendName, setBackendName] = useState<string>('');
  const [telemetry, setTelemetry] = useState({
    fps: 0,
    confidence: 0,
    detected: false,
    visibleCount: 0,
    fullBodyVisible: false,
    torsoVisible: false,
    lightingQuality: 'good' as 'good' | 'dim' | 'bright',
  });

  const engineRef = useRef<PoseDetectionEngine | null>(null);
  const smootherRef = useRef(new KeypointSmoother());
  const poseRef = useRef<TrackedPose>(EMPTY_POSE);
  const isInferringRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const lastInferenceTimeRef = useRef(0);
  const lastFpsTickRef = useRef(performance.now());
  const lastLightingTickRef = useRef(0);
  const frameCounterRef = useRef(0);
  const lightingRef = useRef<'good' | 'dim' | 'bright'>('good');
  const sampleCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const initModel = useCallback(async () => {
    if (!engineRef.current) {
      engineRef.current = new PoseDetectionEngine();
    }
    if (engineRef.current.isReady()) {
      setModelStatus('ready');
      return true;
    }

    setModelStatus('loading');
    setModelError(null);
    try {
      const backend = await engineRef.current.initialize();
      setBackendName(backend);
      setModelStatus('ready');
      return true;
    } catch {
      setModelStatus('error');
      setModelError(
        'Failed to load MoveNet Lightning. Check your connection and reload.'
      );
      return false;
    }
  }, []);

  useEffect(() => {
    if (!sampleCanvasRef.current) {
      const c = document.createElement('canvas');
      c.width = 40;
      c.height = 24;
      sampleCanvasRef.current = c;
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    let cancelled = false;
    smootherRef.current.reset();

    const loop = (now: number) => {
      if (cancelled) return;

      const video = videoRef.current;
      const engine = engineRef.current;

      // Target ~30 FPS inference without overlapping asynchronous calls
      if (
        video &&
        engine?.isReady() &&
        video.readyState >= 2 &&
        video.videoWidth > 0 &&
        !isInferringRef.current &&
        now - lastInferenceTimeRef.current >= 31
      ) {
        isInferringRef.current = true;
        lastInferenceTimeRef.current = now;

        const vw = video.videoWidth;
        const vh = video.videoHeight;
        const cw = canvasSizeRef.current.width || vw;
        const ch = canvasSizeRef.current.height || vh;

        if (sampleCanvasRef.current && now - lastLightingTickRef.current > 900) {
          lastLightingTickRef.current = now;
          lightingRef.current = sampleVideoLighting(video, sampleCanvasRef.current);
        }

        engine
          .estimateKeypoints(video)
          .then((raw) => {
            if (cancelled) return;
            const projected =
              raw.length > 0
                ? projectKeypointsToCanvas(raw, vw, vh, cw, ch, mirrored)
                : [];
            const smoothed = smootherRef.current.smooth(projected, 0.46);
            const tracked = buildTrackedPose(
              smoothed,
              confidenceThreshold,
              lightingRef.current,
              performance.now()
            );

            poseRef.current = tracked;
            frameCounterRef.current += 1;

            const delta = now - lastFpsTickRef.current;
            if (delta >= 500) {
              const fps = Math.round((frameCounterRef.current * 1000) / delta);
              frameCounterRef.current = 0;
              lastFpsTickRef.current = now;
              setTelemetry({
                fps,
                confidence: Math.round(tracked.avgConfidence * 100),
                detected: tracked.detected,
                visibleCount: tracked.visibleCount,
                fullBodyVisible: tracked.fullBodyVisible,
                torsoVisible: tracked.torsoVisible,
                lightingQuality: tracked.lightingQuality,
              });
            }
          })
          .catch(() => {
            // Skip occasional frame glitches without crashing loop
          })
          .finally(() => {
            isInferringRef.current = false;
          });
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      cancelled = true;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      isInferringRef.current = false;
    };
  }, [enabled, mirrored, confidenceThreshold, videoRef, canvasSizeRef]);

  useEffect(() => {
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  return {
    modelStatus,
    modelError,
    backendName,
    initModel,
    poseRef,
    telemetry,
  };
}
