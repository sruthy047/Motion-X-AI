import type { ExerciseId, PoseFeatureFrame, RepPhase } from '../types';

interface RepRule {
  // Returns scalar metric value to track cycle progress (higher OR lower = end position)
  read: (f: PoseFeatureFrame) => number | null;
  startThreshold: number;
  moveThreshold: number;
  endThreshold: number;
  direction: 'decrease' | 'increase';
  minDurationMs: number;
  cooldownMs: number;
  // Optional alternating-side mode (left/right evaluated independently)
  alternating?: boolean;
  readLeft?: (f: PoseFeatureFrame) => number | null;
  readRight?: (f: PoseFeatureFrame) => number | null;
  cueReturn: string;
}

interface SingleTrackState {
  phase: RepPhase;
  phaseEnteredAt: number;
  cycleStartAt: number;
  lastRepAt: number;
  extremeValue: number | null;
}

function makeInitialTrack(): SingleTrackState {
  return {
    phase: 'READY',
    phaseEnteredAt: 0,
    cycleStartAt: 0,
    lastRepAt: 0,
    extremeValue: null,
  };
}

/**
 * Exercise-specific angle, ratio, and vertical-displacement rules with hysteresis
 * and minimum duration guards to prevent noise and duplicate counts.
 */
const REP_RULES: Record<ExerciseId, RepRule> = {
  squats: {
    read: (f) => f.avgKneeAngle,
    startThreshold: 158,
    moveThreshold: 142,
    endThreshold: 120,
    direction: 'decrease',
    minDurationMs: 520,
    cooldownMs: 380,
    cueReturn: 'Stand back up tall',
  },
  'reverse-lunges': {
    read: (f) => f.minKneeAngle,
    startThreshold: 158,
    moveThreshold: 140,
    endThreshold: 122,
    direction: 'decrease',
    minDurationMs: 600,
    cooldownMs: 420,
    cueReturn: 'Step back to standing',
  },
  'side-lunges': {
    read: (f) => f.minKneeAngle,
    startThreshold: 160,
    moveThreshold: 144,
    endThreshold: 128,
    direction: 'decrease',
    minDurationMs: 600,
    cooldownMs: 420,
    cueReturn: 'Return feet to center',
  },
  'calf-raises': {
    read: (f) => f.hipY,
    startThreshold: 0.56,
    moveThreshold: 0.54,
    endThreshold: 0.52,
    direction: 'decrease',
    minDurationMs: 420,
    cooldownMs: 350,
    cueReturn: 'Lower heels slowly',
  },
  'standing-knee-raises': {
    read: () => null,
    alternating: true,
    readLeft: (f) => f.leftKneeLift,
    readRight: (f) => f.rightKneeLift,
    startThreshold: -0.95,
    moveThreshold: -0.68,
    endThreshold: -0.45,
    direction: 'increase',
    minDurationMs: 380,
    cooldownMs: 300,
    cueReturn: 'Lower knee cleanly',
  },
  'standing-leg-curls': {
    read: () => null,
    alternating: true,
    readLeft: (f) => f.rawPose.angles.leftKnee,
    readRight: (f) => f.rawPose.angles.rightKnee,
    startThreshold: 156,
    moveThreshold: 132,
    endThreshold: 105,
    direction: 'decrease',
    minDurationMs: 420,
    cooldownMs: 320,
    cueReturn: 'Extend leg back down',
  },
  'lateral-raises': {
    read: (f) => f.avgShoulderAngle,
    startThreshold: 34,
    moveThreshold: 55,
    endThreshold: 76,
    direction: 'increase',
    minDurationMs: 480,
    cooldownMs: 340,
    cueReturn: 'Lower arms slowly',
  },
  'front-raises': {
    read: (f) => {
      if (f.leftWristRelY === null || f.rightWristRelY === null) return null;
      return -(f.leftWristRelY + f.rightWristRelY) / 2; // higher = wrists raised toward shoulder
    },
    startThreshold: -1.15,
    moveThreshold: -0.68,
    endThreshold: -0.22,
    direction: 'increase',
    minDurationMs: 480,
    cooldownMs: 350,
    cueReturn: 'Lower arms to thighs',
  },
  'shoulder-press': {
    read: (f) => {
      if (f.leftWristRelY === null || f.rightWristRelY === null) return null;
      return -(f.leftWristRelY + f.rightWristRelY) / 2; // >0.4 means overhead
    },
    startThreshold: 0.12,
    moveThreshold: 0.36,
    endThreshold: 0.62,
    direction: 'increase',
    minDurationMs: 460,
    cooldownMs: 340,
    cueReturn: 'Lower hands to shoulders',
  },
  'shoulder-rolls': {
    read: (f) => f.shoulderY,
    startThreshold: 0.34,
    moveThreshold: 0.315,
    endThreshold: 0.295,
    direction: 'decrease',
    minDurationMs: 460,
    cooldownMs: 360,
    cueReturn: 'Complete the shoulder roll',
  },
  'arm-circles': {
    read: (f) =>
      f.leftWristRelY !== null && f.rightWristRelY !== null
        ? (f.leftWristRelY + f.rightWristRelY) / 2
        : null,
    startThreshold: 0.08,
    moveThreshold: -0.02,
    endThreshold: -0.14,
    direction: 'decrease',
    minDurationMs: 420,
    cooldownMs: 320,
    cueReturn: 'Keep circles smooth',
  },
  'reverse-fly': {
    read: (f) =>
      f.leftWristSpread !== null && f.rightWristSpread !== null
        ? (f.leftWristSpread + f.rightWristSpread) / 2
        : null,
    startThreshold: 0.9,
    moveThreshold: 1.35,
    endThreshold: 1.78,
    direction: 'increase',
    minDurationMs: 480,
    cooldownMs: 360,
    cueReturn: 'Bring arms back together',
  },
  'bicep-curls': {
    read: (f) => f.avgElbowAngle,
    startThreshold: 144,
    moveThreshold: 112,
    endThreshold: 72,
    direction: 'decrease',
    minDurationMs: 450,
    cooldownMs: 340,
    cueReturn: 'Extend arms back down',
  },
  'alt-bicep-curls': {
    read: () => null,
    alternating: true,
    readLeft: (f) => f.leftElbowAngle,
    readRight: (f) => f.rightElbowAngle,
    startThreshold: 144,
    moveThreshold: 110,
    endThreshold: 70,
    direction: 'decrease',
    minDurationMs: 400,
    cooldownMs: 280,
    cueReturn: 'Lower forearm smoothly',
  },
  'tricep-extensions': {
    read: (f) => f.avgElbowAngle,
    startThreshold: 82,
    moveThreshold: 115,
    endThreshold: 148,
    direction: 'increase',
    minDurationMs: 460,
    cooldownMs: 350,
    cueReturn: 'Bend elbows behind head',
  },
  'standing-arm-raises': {
    read: (f) => {
      if (f.leftWristRelY === null || f.rightWristRelY === null) return null;
      return -(f.leftWristRelY + f.rightWristRelY) / 2;
    },
    startThreshold: -1.1,
    moveThreshold: -0.3,
    endThreshold: 0.45,
    direction: 'increase',
    minDurationMs: 520,
    cooldownMs: 380,
    cueReturn: 'Lower both arms cleanly',
  },
  'wall-pushups': {
    read: (f) => f.avgElbowAngle,
    startThreshold: 150,
    moveThreshold: 122,
    endThreshold: 96,
    direction: 'decrease',
    minDurationMs: 540,
    cooldownMs: 380,
    cueReturn: 'Press back from the wall',
  },
  'knee-to-elbow-crunches': {
    read: () => null,
    alternating: true,
    readLeft: (f) => f.leftSameSideDist,
    readRight: (f) => f.rightSameSideDist,
    startThreshold: 1.48,
    moveThreshold: 1.15,
    endThreshold: 0.85,
    direction: 'decrease',
    minDurationMs: 420,
    cooldownMs: 300,
    cueReturn: 'Return to tall stance',
  },
  'cross-body-crunches': {
    read: () => null,
    alternating: true,
    readLeft: (f) => f.leftCrossDist,
    readRight: (f) => f.rightCrossDist,
    startThreshold: 1.65,
    moveThreshold: 1.28,
    endThreshold: 0.94,
    direction: 'decrease',
    minDurationMs: 440,
    cooldownMs: 300,
    cueReturn: 'Untwist and reset',
  },
  'torso-twists': {
    read: (f) => f.shoulderWidthRatio,
    startThreshold: 0.62,
    moveThreshold: 0.52,
    endThreshold: 0.44,
    direction: 'decrease',
    minDurationMs: 380,
    cooldownMs: 280,
    cueReturn: 'Rotate back to center',
  },
  'side-bends': {
    read: (f) => (f.shoulderTiltDeg !== null ? Math.abs(f.shoulderTiltDeg) : null),
    startThreshold: 7,
    moveThreshold: 13,
    endThreshold: 19,
    direction: 'increase',
    minDurationMs: 480,
    cooldownMs: 340,
    cueReturn: 'Return upright',
  },
  'cross-body-knee-raises': {
    read: () => null,
    alternating: true,
    readLeft: (f) => f.leftKneeLift,
    readRight: (f) => f.rightKneeLift,
    startThreshold: -0.92,
    moveThreshold: -0.65,
    endThreshold: -0.44,
    direction: 'increase',
    minDurationMs: 400,
    cooldownMs: 300,
    cueReturn: 'Return foot to floor',
  },
  'marching-in-place': {
    read: () => null,
    alternating: true,
    readLeft: (f) => f.leftKneeLift,
    readRight: (f) => f.rightKneeLift,
    startThreshold: -1.05,
    moveThreshold: -0.78,
    endThreshold: -0.58,
    direction: 'increase',
    minDurationMs: 280,
    cooldownMs: 220,
    cueReturn: 'Switch marching leg',
  },
  'step-jacks': {
    read: (f) => {
      if (f.leftWristRelY === null || f.rightWristRelY === null) return null;
      return -(f.leftWristRelY + f.rightWristRelY) / 2;
    },
    startThreshold: -0.85,
    moveThreshold: -0.1,
    endThreshold: 0.38,
    direction: 'increase',
    minDurationMs: 420,
    cooldownMs: 280,
    cueReturn: 'Return arms and step in',
  },
  'alt-side-steps': {
    read: (f) =>
      f.hipCenterX !== null ? Math.abs(f.hipCenterX - 0.5) : null,
    startThreshold: 0.06,
    moveThreshold: 0.11,
    endThreshold: 0.16,
    direction: 'increase',
    minDurationMs: 360,
    cooldownMs: 280,
    cueReturn: 'Step back toward center',
  },
  'alt-forward-punches': {
    read: () => null,
    alternating: true,
    readLeft: (f) => f.leftElbowAngle,
    readRight: (f) => f.rightElbowAngle,
    startThreshold: 96,
    moveThreshold: 128,
    endThreshold: 156,
    direction: 'increase',
    minDurationMs: 260,
    cooldownMs: 210,
    cueReturn: 'Pull guard back in',
  },
};

export interface RepUpdateResult {
  completedRep: boolean;
  count: number;
  phase: RepPhase;
  feedback: string;
}

/**
 * Independent state-machine repetition counter per exercise.
 * Transitions:
 *   READY -> START_POSITION -> MOVEMENT_PHASE -> END_POSITION -> RETURN_TO_START -> (+1 REP)
 */
export class RepetitionCounter {
  private counts: Partial<Record<ExerciseId, number>> = {};
  private primaryTracks: Partial<Record<ExerciseId, SingleTrackState>> = {};
  private altLeftTracks: Partial<Record<ExerciseId, SingleTrackState>> = {};
  private altRightTracks: Partial<Record<ExerciseId, SingleTrackState>> = {};

  // Adaptive baselines for subtle vertical-motion exercises (calf raises, shoulder rolls, side steps)
  private dynamicHipBaseline: number | null = null;
  private dynamicShoulderBaseline: number | null = null;

  public getCount(exerciseId: ExerciseId): number {
    return this.counts[exerciseId] ?? 0;
  }

  public getAllCounts(): Partial<Record<ExerciseId, number>> {
    return { ...this.counts };
  }

  public getTotalReps(): number {
    return Object.values(this.counts).reduce((sum, n) => sum + (n ?? 0), 0);
  }

  public resetExercise(exerciseId: ExerciseId): void {
    this.counts[exerciseId] = 0;
    this.primaryTracks[exerciseId] = makeInitialTrack();
    this.altLeftTracks[exerciseId] = makeInitialTrack();
    this.altRightTracks[exerciseId] = makeInitialTrack();
  }

  /**
   * Resets only the state-machine detection phase for an exercise while
   * preserving its accumulated repetition count.
   */
  public resetPhase(exerciseId: ExerciseId): void {
    this.primaryTracks[exerciseId] = makeInitialTrack();
    this.altLeftTracks[exerciseId] = makeInitialTrack();
    this.altRightTracks[exerciseId] = makeInitialTrack();
  }

  public resetAll(): void {
    this.counts = {};
    this.primaryTracks = {};
    this.altLeftTracks = {};
    this.altRightTracks = {};
    this.dynamicHipBaseline = null;
    this.dynamicShoulderBaseline = null;
  }

  public update(exerciseId: ExerciseId, frame: PoseFeatureFrame): RepUpdateResult {
    const rule = REP_RULES[exerciseId];
    if (!rule) {
      return {
        completedRep: false,
        count: this.getCount(exerciseId),
        phase: 'READY',
        feedback: 'Ready',
      };
    }

    // Track gentle standing baselines for relative vertical movements
    if (frame.hipY !== null && Math.abs(frame.hipVy) < 0.08) {
      this.dynamicHipBaseline =
        this.dynamicHipBaseline === null
          ? frame.hipY
          : this.dynamicHipBaseline * 0.96 + frame.hipY * 0.04;
    }
    if (frame.shoulderY !== null) {
      this.dynamicShoulderBaseline =
        this.dynamicShoulderBaseline === null
          ? frame.shoulderY
          : this.dynamicShoulderBaseline * 0.97 + frame.shoulderY * 0.03;
    }

    if (rule.alternating && rule.readLeft && rule.readRight) {
      if (!this.altLeftTracks[exerciseId]) this.altLeftTracks[exerciseId] = makeInitialTrack();
      if (!this.altRightTracks[exerciseId]) this.altRightTracks[exerciseId] = makeInitialTrack();

      const lVal = rule.readLeft(frame);
      const rVal = rule.readRight(frame);
      const lRes = this.stepTrack(this.altLeftTracks[exerciseId]!, lVal, rule, frame.timestamp);
      const rRes = this.stepTrack(this.altRightTracks[exerciseId]!, rVal, rule, frame.timestamp);

      const completed = lRes.completed || rRes.completed;
      if (completed) {
        this.counts[exerciseId] = (this.counts[exerciseId] ?? 0) + 1;
      }

      const activePhase =
        lRes.phase === 'END_POSITION' || rRes.phase === 'END_POSITION'
          ? 'END_POSITION'
          : lRes.phase === 'MOVEMENT_PHASE' || rRes.phase === 'MOVEMENT_PHASE'
            ? 'MOVEMENT_PHASE'
            : lRes.phase === 'RETURN_TO_START' || rRes.phase === 'RETURN_TO_START'
              ? 'RETURN_TO_START'
              : 'START_POSITION';

      return {
        completedRep: completed,
        count: this.getCount(exerciseId),
        phase: activePhase,
        feedback: completed
          ? 'Rep completed'
          : activePhase === 'END_POSITION'
            ? rule.cueReturn
            : 'Keep moving steadily',
      };
    }

    if (!this.primaryTracks[exerciseId]) {
      this.primaryTracks[exerciseId] = makeInitialTrack();
    }

    // Use dynamic baseline deltas for calf raises & shoulder rolls so camera distance doesn't break detection
    let metric = rule.read(frame);
    let activeRule = rule;

    if (exerciseId === 'calf-raises' && frame.hipY !== null && this.dynamicHipBaseline !== null) {
      metric = this.dynamicHipBaseline - frame.hipY; // positive when rising up onto toes
      activeRule = {
        ...rule,
        startThreshold: 0.004,
        moveThreshold: 0.012,
        endThreshold: 0.02,
        direction: 'increase',
      };
    } else if (
      exerciseId === 'shoulder-rolls' &&
      frame.shoulderY !== null &&
      this.dynamicShoulderBaseline !== null
    ) {
      metric = this.dynamicShoulderBaseline - frame.shoulderY; // positive when shrugging up
      activeRule = {
        ...rule,
        startThreshold: 0.004,
        moveThreshold: 0.011,
        endThreshold: 0.018,
        direction: 'increase',
      };
    }

    const res = this.stepTrack(this.primaryTracks[exerciseId]!, metric, activeRule, frame.timestamp);
    if (res.completed) {
      this.counts[exerciseId] = (this.counts[exerciseId] ?? 0) + 1;
    }

    return {
      completedRep: res.completed,
      count: this.getCount(exerciseId),
      phase: res.phase,
      feedback: res.completed
        ? 'Rep completed'
        : res.phase === 'END_POSITION' || res.phase === 'RETURN_TO_START'
          ? rule.cueReturn
          : res.phase === 'MOVEMENT_PHASE'
            ? 'Good control...'
            : 'Starting position ready',
    };
  }

  private stepTrack(
    state: SingleTrackState,
    value: number | null,
    rule: RepRule,
    now: number
  ): { completed: boolean; phase: RepPhase } {
    if (value === null) {
      return { completed: false, phase: state.phase };
    }

    const atStart =
      rule.direction === 'decrease'
        ? value >= rule.startThreshold
        : value <= rule.startThreshold;

    const moving =
      rule.direction === 'decrease'
        ? value <= rule.moveThreshold
        : value >= rule.moveThreshold;

    const atEnd =
      rule.direction === 'decrease'
        ? value <= rule.endThreshold
        : value >= rule.endThreshold;

    switch (state.phase) {
      case 'READY':
        if (atStart) {
          state.phase = 'START_POSITION';
          state.phaseEnteredAt = now;
        }
        return { completed: false, phase: state.phase };

      case 'START_POSITION':
        if (moving) {
          state.phase = 'MOVEMENT_PHASE';
          state.phaseEnteredAt = now;
          state.cycleStartAt = now;
          state.extremeValue = value;
        }
        return { completed: false, phase: state.phase };

      case 'MOVEMENT_PHASE':
        if (atEnd) {
          state.phase = 'END_POSITION';
          state.phaseEnteredAt = now;
          state.extremeValue = value;
        } else if (atStart && now - state.cycleStartAt > 180) {
          // Incomplete movement aborted — return to start without counting
          state.phase = 'START_POSITION';
          state.phaseEnteredAt = now;
        }
        return { completed: false, phase: state.phase };

      case 'END_POSITION':
        if (!atEnd && moving) {
          state.phase = 'RETURN_TO_START';
          state.phaseEnteredAt = now;
        } else if (atStart) {
          const validDuration = now - state.cycleStartAt >= rule.minDurationMs;
          const validCooldown = now - state.lastRepAt >= rule.cooldownMs;
          state.phase = 'START_POSITION';
          state.phaseEnteredAt = now;
          if (validDuration && validCooldown) {
            state.lastRepAt = now;
            return { completed: true, phase: 'START_POSITION' };
          }
        }
        return { completed: false, phase: state.phase };

      case 'RETURN_TO_START':
        if (atStart) {
          const validDuration = now - state.cycleStartAt >= rule.minDurationMs;
          const validCooldown = now - state.lastRepAt >= rule.cooldownMs;
          state.phase = 'START_POSITION';
          state.phaseEnteredAt = now;
          if (validDuration && validCooldown) {
            state.lastRepAt = now;
            return { completed: true, phase: 'START_POSITION' };
          }
        } else if (atEnd) {
          state.phase = 'END_POSITION';
        }
        return { completed: false, phase: state.phase };

      default:
        return { completed: false, phase: 'READY' };
    }
  }
}
