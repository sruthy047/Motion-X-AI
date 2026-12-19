import type {
  ExerciseId,
  PoseFeatureFrame,
  RecognitionSnapshot,
  TrackedPose,
} from '../types';
import { EXERCISE_MAP, EXERCISES } from '../data/exercises';
import {
  extractPoseFeatures,
  hasRequiredVisibility,
} from '../utils/exerciseValidation';
import { RepetitionCounter } from './RepetitionCounter';

export interface ClassifierPrediction {
  exerciseId: ExerciseId;
  confidence: number; // 0..1
}

/**
 * Modular classifier interface so a trained temporal neural network (e.g. TF.js
 * LSTM/GRU over pose sequences) can be plugged in without rewriting session logic.
 */
export interface ExerciseClassifier {
  classify(
    history: PoseFeatureFrame[],
    latest: PoseFeatureFrame
  ): ClassifierPrediction | null;
}

/**
 * Rule-based temporal exercise classifier operating on normalized MoveNet pose
 * features, joint angles, relative positions, and velocity patterns.
 */
export class RuleBasedExerciseClassifier implements ExerciseClassifier {
  public classify(
    history: PoseFeatureFrame[],
    latest: PoseFeatureFrame
  ): ClassifierPrediction | null {
    if (history.length < 6) return null;

    const window = history.slice(-26); // ~0.85s @ 30fps
    const range = (getter: (f: PoseFeatureFrame) => number | null): number => {
      let min = Infinity;
      let max = -Infinity;
      let count = 0;
      for (const f of window) {
        const v = getter(f);
        if (v === null) continue;
        if (v < min) min = v;
        if (v > max) max = v;
        count += 1;
      }
      return count >= 4 ? max - min : 0;
    };

    const avg = (getter: (f: PoseFeatureFrame) => number | null): number | null => {
      let sum = 0;
      let count = 0;
      for (const f of window) {
        const v = getter(f);
        if (v === null) continue;
        sum += v;
        count += 1;
      }
      return count >= 3 ? sum / count : null;
    };

    const kneeRange = range((f) => f.avgKneeAngle);
    const minKneeRange = range((f) => f.minKneeAngle);
    const lKneeRange = range((f) => f.rawPose.angles.leftKnee);
    const rKneeRange = range((f) => f.rawPose.angles.rightKnee);
    const hipYRange = range((f) => f.hipY);
    const hipXRange = range((f) => f.hipCenterX);
    const elbowAvgRange = range((f) => f.avgElbowAngle);
    const lElbowRange = range((f) => f.leftElbowAngle);
    const rElbowRange = range((f) => f.rightElbowAngle);
    const shoulderAngleRange = range((f) => f.avgShoulderAngle);
    const lWristYRange = range((f) => f.leftWristRelY);
    const rWristYRange = range((f) => f.rightWristRelY);
    const lWristSpreadRange = range((f) => f.leftWristSpread);
    const rWristSpreadRange = range((f) => f.rightWristSpread);
    const lKneeLiftRange = range((f) => f.leftKneeLift);
    const rKneeLiftRange = range((f) => f.rightKneeLift);
    const shoulderTiltRange = range((f) => f.shoulderTiltDeg);
    const shoulderWidthRange = range((f) => f.shoulderWidthRatio);
    const ankleSpreadRange = range((f) => f.ankleSpread);
    const crossDistRange = Math.max(
      range((f) => f.leftCrossDist),
      range((f) => f.rightCrossDist)
    );
    const sameSideDistRange = Math.max(
      range((f) => f.leftSameSideDist),
      range((f) => f.rightSameSideDist)
    );

    const avgElbow = avg((f) => f.avgElbowAngle);
    const avgWristRelY = avg((f) =>
      f.leftWristRelY !== null && f.rightWristRelY !== null
        ? (f.leftWristRelY + f.rightWristRelY) / 2
        : null
    );
    const avgShoulder = avg((f) => f.avgShoulderAngle);
    const minLeftWristY = Math.min(
      ...window.map((f) => f.leftWristRelY ?? 1)
    );
    const minRightWristY = Math.min(
      ...window.map((f) => f.rightWristRelY ?? 1)
    );

    const scores: Partial<Record<ExerciseId, number>> = {};

    // Check minimum motion energy across frame — if completely still, return null
    const motionEnergy =
      kneeRange * 0.6 +
      elbowAvgRange * 0.55 +
      shoulderAngleRange * 0.65 +
      (lWristYRange + rWristYRange) * 28 +
      (lKneeLiftRange + rKneeLiftRange) * 35 +
      shoulderTiltRange * 0.8 +
      hipXRange * 120;

    if (motionEnergy < 12) return null;

    // ─── LEGS ───────────────────────────────────────────────
    if (latest.legsVisible) {
      if (kneeRange > 24 && hipYRange > 0.032) {
        scores.squats = Math.min(0.96, 0.56 + kneeRange / 110 + hipYRange * 1.4);
      }
      if (Math.abs(lKneeRange - rKneeRange) > 18 && minKneeRange > 24) {
        scores['reverse-lunges'] = Math.min(0.9, 0.5 + minKneeRange / 100);
        scores['standing-leg-curls'] =
          hipYRange < 0.035 && latest.anklesVisible
            ? Math.min(0.84, 0.48 + Math.abs(lKneeRange - rKneeRange) / 90)
            : 0;
      }
      if (hipXRange > 0.075 && minKneeRange > 20) {
        scores['side-lunges'] = Math.min(0.88, 0.52 + hipXRange * 2.2);
      }
      if (lKneeLiftRange > 0.22 || rKneeLiftRange > 0.22) {
        const liftStrength = Math.max(lKneeLiftRange, rKneeLiftRange);
        scores['standing-knee-raises'] = Math.min(0.92, 0.5 + liftStrength * 0.62);
        if (lKneeLiftRange > 0.16 && rKneeLiftRange > 0.16) {
          scores['marching-in-place'] = Math.min(
            0.88,
            0.46 + (lKneeLiftRange + rKneeLiftRange) * 0.5
          );
        }
      }
    }

    // ─── ARMS & SHOULDERS ───────────────────────────────────
    if (latest.armsVisible) {
      const bothWristsOverhead = minLeftWristY < -0.25 && minRightWristY < -0.25;

      // Bicep Curls (both elbows flexing together while wrists stay below shoulders)
      if (
        lElbowRange > 32 &&
        rElbowRange > 32 &&
        !bothWristsOverhead &&
        shoulderAngleRange < 38
      ) {
        scores['bicep-curls'] = Math.min(0.95, 0.58 + elbowAvgRange / 120);
      }

      // Alternating Bicep Curls
      if (
        Math.abs(lElbowRange - rElbowRange) > 22 &&
        Math.max(lElbowRange, rElbowRange) > 34 &&
        !bothWristsOverhead
      ) {
        scores['alt-bicep-curls'] = Math.min(
          0.93,
          0.56 + Math.max(lElbowRange, rElbowRange) / 115
        );
      }

      // Forward Punches (alternating brisk elbow extension + low vertical wrist drift)
      if (
        Math.max(lElbowRange, rElbowRange) > 30 &&
        Math.abs(lElbowRange - rElbowRange) > 16 &&
        avgWristRelY !== null &&
        avgWristRelY > 0.05 &&
        avgWristRelY < 0.72 &&
        Math.max(Math.abs(latest.leftWristVx), Math.abs(latest.rightWristVx)) > 0.45
      ) {
        scores['alt-forward-punches'] = Math.min(0.9, 0.55 + Math.max(lElbowRange, rElbowRange) / 130);
      }

      // Lateral Raises (arms straight, sweeping wide out to shoulder level)
      if (
        shoulderAngleRange > 26 &&
        (lWristSpreadRange > 0.35 || rWristSpreadRange > 0.35) &&
        (avgElbow === null || avgElbow > 128) &&
        ankleSpreadRange < 0.45
      ) {
        scores['lateral-raises'] = Math.min(0.95, 0.56 + shoulderAngleRange / 100);
      }

      // Front Raises (wrists climb forward near shoulder without huge lateral spread)
      if (
        lWristYRange > 0.4 &&
        rWristYRange > 0.4 &&
        lWristSpreadRange < 0.38 &&
        rWristSpreadRange < 0.38 &&
        (avgElbow === null || avgElbow > 125)
      ) {
        scores['front-raises'] = Math.min(0.88, 0.52 + (lWristYRange + rWristYRange) * 0.25);
      }

      // Shoulder Press (both wrists overhead + active elbow extension/flexion)
      if (bothWristsOverhead && lElbowRange > 26 && rElbowRange > 26) {
        scores['shoulder-press'] = Math.min(0.95, 0.6 + elbowAvgRange / 120);
      }

      // Standing Arm Raises (full sweep from below hips to overhead with straight arms)
      if (
        bothWristsOverhead &&
        lWristYRange > 0.95 &&
        rWristYRange > 0.95 &&
        (avgElbow === null || avgElbow > 130)
      ) {
        scores['standing-arm-raises'] = Math.min(
          0.92,
          0.56 + (lWristYRange + rWristYRange) * 0.16
        );
      }

      // Step Jacks (overhead arms + wider stepping ankles)
      if (
        bothWristsOverhead &&
        (ankleSpreadRange > 0.42 || hipXRange > 0.06)
      ) {
        scores['step-jacks'] = Math.min(0.94, 0.58 + ankleSpreadRange * 0.32);
      }

      // Tricep Extensions (arms held high overhead, bending elbows)
      if (
        avgWristRelY !== null &&
        avgWristRelY < -0.22 &&
        avgShoulder !== null &&
        avgShoulder > 110 &&
        elbowAvgRange > 28
      ) {
        scores['tricep-extensions'] = Math.min(0.89, 0.52 + elbowAvgRange / 120);
      }

      // Arm Circles (arms near shoulder level with small circular oscillation)
      if (
        avgShoulder !== null &&
        avgShoulder > 62 &&
        avgShoulder < 118 &&
        lWristYRange > 0.08 &&
        lWristYRange < 0.48 &&
        rWristYRange > 0.08 &&
        rWristYRange < 0.48
      ) {
        scores['arm-circles'] = Math.min(0.82, 0.5 + (lWristYRange + rWristYRange) * 0.4);
      }
    }

    // ─── CORE & CARDIO ──────────────────────────────────────
    if (latest.torsoVisible) {
      if (shoulderTiltRange > 11 && hipYRange < 0.04) {
        scores['side-bends'] = Math.min(0.92, 0.52 + shoulderTiltRange / 40);
      }
      if (shoulderWidthRange > 0.11 && hipXRange < 0.05 && elbowAvgRange < 26) {
        scores['torso-twists'] = Math.min(0.84, 0.48 + shoulderWidthRange * 1.4);
      }
      if (hipXRange > 0.085 && kneeRange < 20 && shoulderAngleRange < 28) {
        scores['alt-side-steps'] = Math.min(0.9, 0.52 + hipXRange * 2.1);
      }
      if (
        latest.legsVisible &&
        latest.armsVisible &&
        Math.max(lKneeLiftRange, rKneeLiftRange) > 0.2
      ) {
        if (crossDistRange > 0.45 && crossDistRange > sameSideDistRange) {
          scores['cross-body-crunches'] = Math.min(0.92, 0.52 + crossDistRange * 0.35);
        } else if (sameSideDistRange > 0.45) {
          scores['knee-to-elbow-crunches'] = Math.min(0.9, 0.5 + sameSideDistRange * 0.34);
        }
      }
    }

    let bestId: ExerciseId | null = null;
    let bestScore = 0;

    for (const [id, score] of Object.entries(scores) as Array<[ExerciseId, number]>) {
      if (score > bestScore) {
        bestScore = score;
        bestId = id;
      }
    }

    if (!bestId || bestScore < 0.5) return null;
    return { exerciseId: bestId, confidence: bestScore };
  }
}

export class ExerciseRecognitionEngine {
  private classifier: ExerciseClassifier;
  private repCounter = new RepetitionCounter();
  private history: PoseFeatureFrame[] = [];
  private voteWindow: Array<ExerciseId | null> = [];
  private activeExerciseId: ExerciseId | null = null;
  private activeConfidence = 0;
  private confidenceSamples: number[] = [];
  private lastRepEvent: RecognitionSnapshot['lastRepEvent'] = null;
  private autoSwitchEvent: RecognitionSnapshot['autoSwitchEvent'] = null;

  constructor(classifier: ExerciseClassifier = new RuleBasedExerciseClassifier()) {
    this.classifier = classifier;
  }

  public setClassifier(classifier: ExerciseClassifier) {
    this.classifier = classifier;
  }

  public resetSession(): void {
    this.history = [];
    this.voteWindow = [];
    this.activeExerciseId = null;
    this.activeConfidence = 0;
    this.confidenceSamples = [];
    this.lastRepEvent = null;
    this.autoSwitchEvent = null;
    this.repCounter.resetAll();
  }

  public resetSingleExercise(exerciseId: ExerciseId): void {
    this.repCounter.resetExercise(exerciseId);
    this.history = [];
    this.voteWindow = [];
  }

  /**
   * Switches active exercise immediately, preserving all existing rep counts
   * and resetting the movement detection phase for the newly selected exercise.
   */
  public switchExercise(exerciseId: ExerciseId): void {
    this.repCounter.resetPhase(exerciseId);
    this.history = [];
    this.voteWindow = [];
    this.activeExerciseId = exerciseId;
  }

  public processPose(
    pose: TrackedPose,
    threshold: number,
    lockedExerciseId: ExerciseId | null = null,
    countingEnabled = true
  ): RecognitionSnapshot {
    const prevFrame = this.history.length > 0 ? this.history[this.history.length - 1] : null;
    const featureFrame = extractPoseFeatures(pose, prevFrame, threshold);

    const exerciseVisibility: Partial<Record<ExerciseId, boolean>> = {};
    for (const ex of EXERCISES) {
      exerciseVisibility[ex.id] = hasRequiredVisibility(pose, ex, threshold);
    }

    if (!pose.detected) {
      return {
        activeExerciseId: lockedExerciseId ?? this.activeExerciseId,
        candidateExerciseId: null,
        statusText: 'Step into camera view',
        confidence: 0,
        activePhase: 'READY',
        feedbackText: 'Tracking paused',
        repCounts: this.repCounter.getAllCounts(),
        totalReps: this.repCounter.getTotalReps(),
        lastRepEvent: this.lastRepEvent,
        autoSwitchEvent: this.autoSwitchEvent,
        exerciseVisibility,
        confidenceSamples: this.confidenceSamples,
      };
    }

    this.history.push(featureFrame);
    if (this.history.length > 48) {
      this.history.shift();
    }

    // Guided Routine mode locks recognition directly to the active routine exercise
    if (lockedExerciseId) {
      const def = EXERCISE_MAP[lockedExerciseId];
      const visible = exerciseVisibility[lockedExerciseId] ?? true;
      this.activeExerciseId = lockedExerciseId;
      this.activeConfidence = visible ? Math.round(pose.avgConfidence * 100) : 0;

      if (!visible) {
        return {
          activeExerciseId: lockedExerciseId,
          candidateExerciseId: null,
          statusText: `${def.shortName} · adjust framing`,
          confidence: this.activeConfidence,
          activePhase: 'READY',
          feedbackText: def.cameraTip,
          repCounts: this.repCounter.getAllCounts(),
          totalReps: this.repCounter.getTotalReps(),
          lastRepEvent: this.lastRepEvent,
          autoSwitchEvent: this.autoSwitchEvent,
          exerciseVisibility,
          confidenceSamples: this.confidenceSamples,
        };
      }

      const repRes = countingEnabled
        ? this.repCounter.update(lockedExerciseId, featureFrame)
        : {
            completedRep: false,
            count: this.repCounter.getCount(lockedExerciseId),
            phase: 'READY' as const,
            feedback: 'Paused',
          };

      if (countingEnabled) {
        this.confidenceSamples.push(this.activeConfidence);
        if (this.confidenceSamples.length > 240) this.confidenceSamples.shift();
      }

      if (repRes.completedRep) {
        this.lastRepEvent = {
          exerciseId: lockedExerciseId,
          count: repRes.count,
          timestamp: pose.timestamp,
        };
      }

      return {
        activeExerciseId: lockedExerciseId,
        candidateExerciseId: lockedExerciseId,
        statusText: `${def.shortName}`,
        confidence: this.activeConfidence,
        activePhase: repRes.phase,
        feedbackText: repRes.feedback,
        repCounts: this.repCounter.getAllCounts(),
        totalReps: this.repCounter.getTotalReps(),
        lastRepEvent: this.lastRepEvent,
        autoSwitchEvent: this.autoSwitchEvent,
        exerciseVisibility,
        confidenceSamples: this.confidenceSamples,
      };
    }

    // Free Mode / 30-Second Challenge: automatic exercise classification + switching
    const prediction = this.classifier.classify(this.history, featureFrame);
    this.voteWindow.push(prediction ? prediction.exerciseId : null);
    if (this.voteWindow.length > 10) {
      this.voteWindow.shift();
    }

    // Temporal majority smoothing to suppress noisy one-frame flips
    const tally: Partial<Record<ExerciseId, number>> = {};
    for (const v of this.voteWindow) {
      if (!v) continue;
      tally[v] = (tally[v] ?? 0) + 1;
    }

    let winner: ExerciseId | null = null;
    let winnerVotes = 0;
    for (const [id, votes] of Object.entries(tally) as Array<[ExerciseId, number]>) {
      if (votes > winnerVotes) {
        winnerVotes = votes;
        winner = id;
      }
    }

    const smoothedSwitch = winner !== null && winnerVotes >= 5;
    if (smoothedSwitch && winner !== null && winner !== this.activeExerciseId) {
      this.activeExerciseId = winner;
      this.autoSwitchEvent = { exerciseId: winner, timestamp: pose.timestamp };
    }

    if (prediction && winner === prediction.exerciseId) {
      this.activeConfidence = Math.round(prediction.confidence * 100);
    } else if (!prediction && winnerVotes === 0) {
      this.activeConfidence = 0;
    }

    let activePhase: RecognitionSnapshot['activePhase'] = 'READY';
    let feedbackText = 'Waiting for movement';
    let statusText = 'Waiting for movement';

    if (winner && !smoothedSwitch) {
      statusText = 'Identifying exercise...';
      feedbackText = 'Hold steady movement';
    } else if (this.activeExerciseId) {
      const def = EXERCISE_MAP[this.activeExerciseId];
      statusText = def.name;
      if (countingEnabled && exerciseVisibility[this.activeExerciseId]) {
        const repRes = this.repCounter.update(this.activeExerciseId, featureFrame);
        activePhase = repRes.phase;
        feedbackText = repRes.feedback;
        if (repRes.completedRep) {
          this.lastRepEvent = {
            exerciseId: this.activeExerciseId,
            count: repRes.count,
            timestamp: pose.timestamp,
          };
        }
        this.confidenceSamples.push(this.activeConfidence);
        if (this.confidenceSamples.length > 240) this.confidenceSamples.shift();
      } else if (!exerciseVisibility[this.activeExerciseId]) {
        feedbackText = def.cameraTip;
      }
    } else if (prediction) {
      statusText = 'Identifying exercise...';
      feedbackText = 'Keep moving cleanly';
    }

    return {
      activeExerciseId: this.activeExerciseId,
      candidateExerciseId: winner,
      statusText,
      confidence: this.activeConfidence,
      activePhase,
      feedbackText,
      repCounts: this.repCounter.getAllCounts(),
      totalReps: this.repCounter.getTotalReps(),
      lastRepEvent: this.lastRepEvent,
      autoSwitchEvent: this.autoSwitchEvent,
      exerciseVisibility,
      confidenceSamples: this.confidenceSamples,
    };
  }
}
