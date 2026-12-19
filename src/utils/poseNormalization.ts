import type { Keypoint } from '@tensorflow-models/pose-detection';
import type { KeypointName, NormalizedKeypoint, TrackedPose } from '../types';
import { computeAllJointAngles } from './angleCalculator';

export const MOVENET_KEYPOINT_NAMES: KeypointName[] = [
  'nose',
  'left_eye',
  'right_eye',
  'left_ear',
  'right_ear',
  'left_shoulder',
  'right_shoulder',
  'left_elbow',
  'right_elbow',
  'left_wrist',
  'right_wrist',
  'left_hip',
  'right_hip',
  'left_knee',
  'right_knee',
  'left_ankle',
  'right_ankle',
];

export const SKELETON_CONNECTIONS: Array<[KeypointName, KeypointName]> = [
  ['nose', 'left_eye'],
  ['nose', 'right_eye'],
  ['left_eye', 'left_ear'],
  ['right_eye', 'right_ear'],
  ['left_shoulder', 'right_shoulder'],
  ['left_shoulder', 'left_hip'],
  ['right_shoulder', 'right_hip'],
  ['left_hip', 'right_hip'],
  ['left_shoulder', 'left_elbow'],
  ['left_elbow', 'left_wrist'],
  ['right_shoulder', 'right_elbow'],
  ['right_elbow', 'right_wrist'],
  ['left_hip', 'left_knee'],
  ['left_knee', 'left_ankle'],
  ['right_hip', 'right_knee'],
  ['right_knee', 'right_ankle'],
];

/**
 * Projects raw MoveNet video-pixel coordinates into normalized 0..1 coordinates
 * aligned exactly with an HTML5 <video> element using `object-fit: cover`.
 */
export function projectKeypointsToCanvas(
  rawKeypoints: Keypoint[],
  videoWidth: number,
  videoHeight: number,
  canvasWidth: number,
  canvasHeight: number,
  mirrored: boolean
): NormalizedKeypoint[] {
  if (!videoWidth || !videoHeight || !canvasWidth || !canvasHeight) return [];

  const videoAspect = videoWidth / videoHeight;
  const canvasAspect = canvasWidth / canvasHeight;

  let drawWidth = canvasWidth;
  let drawHeight = canvasHeight;
  let offsetX = 0;
  let offsetY = 0;

  if (videoAspect > canvasAspect) {
    drawHeight = canvasHeight;
    drawWidth = canvasHeight * videoAspect;
    offsetX = (canvasWidth - drawWidth) / 2;
  } else {
    drawWidth = canvasWidth;
    drawHeight = canvasWidth / videoAspect;
    offsetY = (canvasHeight - drawHeight) / 2;
  }

  return MOVENET_KEYPOINT_NAMES.map((name, i) => {
    const kp = rawKeypoints[i] ?? rawKeypoints.find((k) => k.name === name);
    const score = kp?.score ?? 0;
    let nx = kp ? kp.x / videoWidth : 0.5;
    const ny = kp ? kp.y / videoHeight : 0.5;
    if (mirrored) nx = 1 - nx;

    return {
      name,
      x: (offsetX + nx * drawWidth) / canvasWidth,
      y: (offsetY + ny * drawHeight) / canvasHeight,
      score,
    };
  });
}

export function buildTrackedPose(
  keypoints: NormalizedKeypoint[],
  threshold: number,
  lightingQuality: 'good' | 'dim' | 'bright',
  timestamp: number
): TrackedPose {
  const map: Partial<Record<KeypointName, NormalizedKeypoint>> = {};
  let scoreSum = 0;
  let visibleCount = 0;

  for (const kp of keypoints) {
    map[kp.name] = kp;
    scoreSum += kp.score;
    if (kp.score >= threshold) visibleCount += 1;
  }

  const avgConfidence = keypoints.length ? scoreSum / keypoints.length : 0;
  const ls = map.left_shoulder;
  const rs = map.right_shoulder;
  const lh = map.left_hip;
  const rh = map.right_hip;
  const lk = map.left_knee;
  const rk = map.right_knee;
  const la = map.left_ankle;
  const ra = map.right_ankle;

  const torsoAnchors = [ls, rs, lh, rh].filter(
    (kp): kp is NormalizedKeypoint => Boolean(kp && kp.score >= threshold)
  );

  const torsoVisible = Boolean(
    ls && rs && ls.score >= threshold && rs.score >= threshold && visibleCount >= 5
  );

  const hipsVisible = Boolean(
    (lh && lh.score >= threshold) || (rh && rh.score >= threshold)
  );
  const kneesVisible = Boolean(
    (lk && lk.score >= threshold) || (rk && rk.score >= threshold)
  );
  const anklesVisible = Boolean(
    (la && la.score >= threshold) || (ra && ra.score >= threshold)
  );

  const fullBodyVisible =
    torsoVisible && hipsVisible && kneesVisible && anklesVisible && visibleCount >= 11;

  let bodyCenter: { x: number; y: number } | null = null;
  if (torsoAnchors.length >= 2) {
    bodyCenter = {
      x: torsoAnchors.reduce((acc, p) => acc + p.x, 0) / torsoAnchors.length,
      y: torsoAnchors.reduce((acc, p) => acc + p.y, 0) / torsoAnchors.length,
    };
  }

  const shoulderWidth =
    ls && rs ? Math.max(0.06, Math.hypot(ls.x - rs.x, ls.y - rs.y)) : 0.16;

  const torsoHeight =
    ls && rs && lh && rh
      ? Math.max(
          0.1,
          Math.hypot(
            (ls.x + rs.x) / 2 - (lh.x + rh.x) / 2,
            (ls.y + rs.y) / 2 - (lh.y + rh.y) / 2
          )
        )
      : 0.24;

  const angles = computeAllJointAngles(map, Math.max(0.2, threshold * 0.72));
  const detected = visibleCount >= 4 && avgConfidence >= Math.max(0.18, threshold * 0.62);

  return {
    keypoints,
    map,
    angles,
    avgConfidence,
    visibleCount,
    bodyCenter,
    shoulderWidth,
    torsoHeight,
    torsoVisible,
    fullBodyVisible,
    lightingQuality,
    detected,
    timestamp,
  };
}

export function sampleVideoLighting(
  video: HTMLVideoElement,
  sampleCanvas: HTMLCanvasElement
): 'good' | 'dim' | 'bright' {
  const ctx = sampleCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || video.videoWidth === 0) return 'good';
  ctx.drawImage(video, 0, 0, sampleCanvas.width, sampleCanvas.height);
  const { data } = ctx.getImageData(0, 0, sampleCanvas.width, sampleCanvas.height);
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) {
    sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }
  const avg = sum / Math.max(1, data.length / 4);
  if (avg < 52) return 'dim';
  if (avg > 218) return 'bright';
  return 'good';
}
