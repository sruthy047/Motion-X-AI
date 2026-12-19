import type { ExerciseDefinition, PoseFeatureFrame, TrackedPose } from '../types';
import { calculateTiltDeg } from './angleCalculator';

export function hasRequiredVisibility(
  pose: TrackedPose,
  exercise: ExerciseDefinition,
  threshold: number
): boolean {
  const m = pose.map;
  const minScore = Math.max(0.18, threshold * 0.72);

  for (const region of exercise.requiredRegions) {
    if (region === 'torso') {
      if (
        !m.left_shoulder ||
        !m.right_shoulder ||
        m.left_shoulder.score < minScore ||
        m.right_shoulder.score < minScore
      ) {
        return false;
      }
    }
    if (region === 'arms') {
      const lArm =
        m.left_elbow &&
        m.left_wrist &&
        m.left_elbow.score >= minScore &&
        m.left_wrist.score >= minScore;
      const rArm =
        m.right_elbow &&
        m.right_wrist &&
        m.right_elbow.score >= minScore &&
        m.right_wrist.score >= minScore;
      if (!lArm && !rArm) return false;
    }
    if (region === 'legs') {
      const hipsOk =
        (m.left_hip && m.left_hip.score >= minScore) ||
        (m.right_hip && m.right_hip.score >= minScore);
      const kneesOk =
        (m.left_knee && m.left_knee.score >= minScore) ||
        (m.right_knee && m.right_knee.score >= minScore);
      if (!hipsOk || !kneesOk) return false;
    }
    if (region === 'ankles') {
      const anklesOk =
        (m.left_ankle && m.left_ankle.score >= minScore) ||
        (m.right_ankle && m.right_ankle.score >= minScore);
      if (!anklesOk) return false;
    }
  }

  return true;
}

export function extractPoseFeatures(
  pose: TrackedPose,
  prevFrame: PoseFeatureFrame | null,
  threshold: number
): PoseFeatureFrame {
  const m = pose.map;
  const a = pose.angles;
  const minScore = Math.max(0.18, threshold * 0.72);

  const avg = (v1: number | null, v2: number | null) => {
    if (v1 !== null && v2 !== null) return (v1 + v2) / 2;
    return v1 ?? v2;
  };

  const minVal = (v1: number | null, v2: number | null) => {
    if (v1 !== null && v2 !== null) return Math.min(v1, v2);
    return v1 ?? v2;
  };

  const torsoH = pose.torsoHeight || 0.24;
  const shoulderW = pose.shoulderWidth || 0.16;

  const ls = m.left_shoulder;
  const rs = m.right_shoulder;
  const lh = m.left_hip;
  const rh = m.right_hip;
  const le = m.left_elbow;
  const re = m.right_elbow;
  const lw = m.left_wrist;
  const rw = m.right_wrist;
  const lk = m.left_knee;
  const rk = m.right_knee;
  const la = m.left_ankle;
  const ra = m.right_ankle;

  const shoulderY =
    ls && rs && ls.score >= minScore && rs.score >= minScore
      ? (ls.y + rs.y) / 2
      : ls && ls.score >= minScore
        ? ls.y
        : rs && rs.score >= minScore
          ? rs.y
          : null;

  const hipY =
    lh && rh && lh.score >= minScore && rh.score >= minScore
      ? (lh.y + rh.y) / 2
      : lh && lh.score >= minScore
        ? lh.y
        : rh && rh.score >= minScore
          ? rh.y
          : null;

  const hipCenterX =
    lh && rh && lh.score >= minScore && rh.score >= minScore
      ? (lh.x + rh.x) / 2
      : ls && rs && ls.score >= minScore && rs.score >= minScore
        ? (ls.x + rs.x) / 2
        : null;

  const leftWristRelY =
    lw && ls && lw.score >= minScore && ls.score >= minScore
      ? (lw.y - ls.y) / torsoH
      : null;
  const rightWristRelY =
    rw && rs && rw.score >= minScore && rs.score >= minScore
      ? (rw.y - rs.y) / torsoH
      : null;

  const leftWristRelX =
    lw && hipCenterX !== null && lw.score >= minScore
      ? (lw.x - hipCenterX) / shoulderW
      : null;
  const rightWristRelX =
    rw && hipCenterX !== null && rw.score >= minScore
      ? (rw.x - hipCenterX) / shoulderW
      : null;

  const leftWristSpread =
    lw && ls && lw.score >= minScore && ls.score >= minScore
      ? Math.abs(lw.x - ls.x) / shoulderW
      : null;
  const rightWristSpread =
    rw && rs && rw.score >= minScore && rs.score >= minScore
      ? Math.abs(rw.x - rs.x) / shoulderW
      : null;

  const leftKneeLift =
    lk && lh && lk.score >= minScore && lh.score >= minScore
      ? (lh.y - lk.y) / torsoH
      : null; // higher = knee closer to hip height
  const rightKneeLift =
    rk && rh && rk.score >= minScore && rh.score >= minScore
      ? (rh.y - rk.y) / torsoH
      : null;

  const ankleSpread =
    la && ra && la.score >= minScore && ra.score >= minScore
      ? Math.abs(la.x - ra.x) / shoulderW
      : null;

  const distNorm = (p1?: typeof ls, p2?: typeof ls) => {
    if (!p1 || !p2 || p1.score < minScore || p2.score < minScore) return null;
    return Math.hypot(p1.x - p2.x, p1.y - p2.y) / torsoH;
  };

  const dt = prevFrame
    ? Math.max(0.016, (pose.timestamp - prevFrame.timestamp) / 1000)
    : 0.033;

  const vel = (curr: number | null, prev: number | null | undefined) =>
    curr !== null && prev !== null && prev !== undefined ? (curr - prev) / dt : 0;

  const armsVisible =
    (Boolean(le && lw && le.score >= minScore && lw.score >= minScore) ||
      Boolean(re && rw && re.score >= minScore && rw.score >= minScore));
  const legsVisible =
    (Boolean(lh && lk && lh.score >= minScore && lk.score >= minScore) ||
      Boolean(rh && rk && rh.score >= minScore && rk.score >= minScore));
  const anklesVisible =
    Boolean(la && la.score >= minScore) || Boolean(ra && ra.score >= minScore);
  const torsoVisible = pose.torsoVisible;

  return {
    timestamp: pose.timestamp,
    avgKneeAngle: avg(a.leftKnee, a.rightKnee),
    minKneeAngle: minVal(a.leftKnee, a.rightKnee),
    avgHipAngle: avg(a.leftHip, a.rightHip),
    avgElbowAngle: avg(a.leftElbow, a.rightElbow),
    leftElbowAngle: a.leftElbow,
    rightElbowAngle: a.rightElbow,
    leftShoulderAngle: a.leftShoulder,
    rightShoulderAngle: a.rightShoulder,
    avgShoulderAngle: avg(a.leftShoulder, a.rightShoulder),
    hipY,
    shoulderY,
    shoulderWidth: shoulderW,
    torsoHeight: torsoH,
    torsoLeanDeg: a.torsoLeanDeg,
    leftWristRelY,
    rightWristRelY,
    leftWristRelX,
    rightWristRelX,
    leftWristSpread,
    rightWristSpread,
    leftKneeLift,
    rightKneeLift,
    leftAnkleY: la && la.score >= minScore ? la.y : null,
    rightAnkleY: ra && ra.score >= minScore ? ra.y : null,
    hipCenterX,
    ankleSpread,
    leftCrossDist: distNorm(re, lk),
    rightCrossDist: distNorm(le, rk),
    leftSameSideDist: distNorm(le, lk),
    rightSameSideDist: distNorm(re, rk),
    shoulderWidthRatio: torsoH > 0 ? shoulderW / torsoH : null,
    shoulderTiltDeg: calculateTiltDeg(ls, rs, minScore),
    armsVisible,
    legsVisible,
    anklesVisible,
    torsoVisible,
    hipVy: vel(hipY, prevFrame?.hipY),
    hipVx: vel(hipCenterX, prevFrame?.hipCenterX),
    leftWristVy: vel(leftWristRelY, prevFrame?.leftWristRelY),
    rightWristVy: vel(rightWristRelY, prevFrame?.rightWristRelY),
    leftWristVx: vel(leftWristRelX, prevFrame?.leftWristRelX),
    rightWristVx: vel(rightWristRelX, prevFrame?.rightWristRelX),
    rawPose: pose,
  };
}
