import type { JointAngles, KeypointName, NormalizedKeypoint } from '../types';

export function calculateAngle(
  a?: NormalizedKeypoint,
  b?: NormalizedKeypoint,
  c?: NormalizedKeypoint,
  minScore = 0.25
): number | null {
  if (!a || !b || !c) return null;
  if (a.score < minScore || b.score < minScore || c.score < minScore) return null;

  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const cbx = c.x - b.x;
  const cby = c.y - b.y;

  const magA = Math.hypot(abx, aby);
  const magC = Math.hypot(cbx, cby);
  if (magA < 1e-4 || magC < 1e-4) return null;

  const dot = abx * cbx + aby * cby;
  const cos = Math.max(-1, Math.min(1, dot / (magA * magC)));
  return (Math.acos(cos) * 180) / Math.PI;
}

export function calculateTiltDeg(
  a?: NormalizedKeypoint,
  b?: NormalizedKeypoint,
  minScore = 0.25
): number | null {
  if (!a || !b || a.score < minScore || b.score < minScore) return null;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (Math.hypot(dx, dy) < 1e-4) return null;
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

export function calculateTorsoLeanDeg(
  leftShoulder?: NormalizedKeypoint,
  rightShoulder?: NormalizedKeypoint,
  leftHip?: NormalizedKeypoint,
  rightHip?: NormalizedKeypoint,
  minScore = 0.25
): number | null {
  const sOk =
    leftShoulder &&
    rightShoulder &&
    leftShoulder.score >= minScore &&
    rightShoulder.score >= minScore;
  const hOk =
    leftHip && rightHip && leftHip.score >= minScore && rightHip.score >= minScore;
  if (!sOk || !hOk) return null;

  const sx = (leftShoulder.x + rightShoulder.x) / 2;
  const sy = (leftShoulder.y + rightShoulder.y) / 2;
  const hx = (leftHip.x + rightHip.x) / 2;
  const hy = (leftHip.y + rightHip.y) / 2;

  const dx = sx - hx;
  const dy = hy - sy; // positive when upright
  if (Math.hypot(dx, dy) < 1e-4) return null;
  return (Math.atan2(dx, dy) * 180) / Math.PI;
}

export function computeAllJointAngles(
  map: Partial<Record<KeypointName, NormalizedKeypoint>>,
  minScore = 0.24
): JointAngles {
  return {
    leftElbow: calculateAngle(map.left_shoulder, map.left_elbow, map.left_wrist, minScore),
    rightElbow: calculateAngle(map.right_shoulder, map.right_elbow, map.right_wrist, minScore),
    leftShoulder: calculateAngle(map.left_hip, map.left_shoulder, map.left_elbow, minScore),
    rightShoulder: calculateAngle(map.right_hip, map.right_shoulder, map.right_elbow, minScore),
    leftHip: calculateAngle(map.left_shoulder, map.left_hip, map.left_knee, minScore),
    rightHip: calculateAngle(map.right_shoulder, map.right_hip, map.right_knee, minScore),
    leftKnee: calculateAngle(map.left_hip, map.left_knee, map.left_ankle, minScore),
    rightKnee: calculateAngle(map.right_hip, map.right_knee, map.right_ankle, minScore),
    torsoLeanDeg: calculateTorsoLeanDeg(
      map.left_shoulder,
      map.right_shoulder,
      map.left_hip,
      map.right_hip,
      minScore
    ),
  };
}
