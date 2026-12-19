import { useCallback, useEffect, useRef, useState } from 'react';
import type { ExerciseId, RecognitionSnapshot, TrackedPose } from '../types';
import { ExerciseRecognitionEngine } from '../engines/ExerciseRecognitionEngine';

const EMPTY_SNAPSHOT: RecognitionSnapshot = {
  activeExerciseId: null,
  candidateExerciseId: null,
  statusText: 'Waiting for movement',
  confidence: 0,
  activePhase: 'READY',
  feedbackText: 'Begin any supported exercise',
  repCounts: {},
  totalReps: 0,
  lastRepEvent: null,
  autoSwitchEvent: null,
  exerciseVisibility: {},
  confidenceSamples: [],
};

interface UseExerciseRecognitionOptions {
  poseRef: React.MutableRefObject<TrackedPose>;
  active: boolean;
  confidenceThreshold: number;
  lockedExerciseId: ExerciseId | null;
  countingEnabled: boolean;
  onRepCompleted?: (exerciseId: ExerciseId, count: number) => void;
  onExerciseSwitched?: (exerciseId: ExerciseId) => void;
}

export function useExerciseRecognition({
  poseRef,
  active,
  confidenceThreshold,
  lockedExerciseId,
  countingEnabled,
  onRepCompleted,
  onExerciseSwitched,
}: UseExerciseRecognitionOptions) {
  const engineRef = useRef<ExerciseRecognitionEngine>(new ExerciseRecognitionEngine());
  const snapshotRef = useRef<RecognitionSnapshot>(EMPTY_SNAPSHOT);
  const [snapshot, setSnapshot] = useState<RecognitionSnapshot>(EMPTY_SNAPSHOT);

  const lastRepTimestampRef = useRef<number>(0);
  const lastSwitchTimestampRef = useRef<number>(0);
  const lastPoseTimestampRef = useRef<number>(0);
  const lastUiPushRef = useRef<number>(0);

  const onRepRef = useRef(onRepCompleted);
  onRepRef.current = onRepCompleted;
  const onSwitchRef = useRef(onExerciseSwitched);
  onSwitchRef.current = onExerciseSwitched;

  const resetAll = useCallback(() => {
    engineRef.current.resetSession();
    lastRepTimestampRef.current = 0;
    lastSwitchTimestampRef.current = 0;
    snapshotRef.current = EMPTY_SNAPSHOT;
    setSnapshot(EMPTY_SNAPSHOT);
  }, []);

  const resetExercise = useCallback((exerciseId: ExerciseId) => {
    engineRef.current.resetSingleExercise(exerciseId);
    lastRepTimestampRef.current = 0;
    setSnapshot((prev) => ({
      ...prev,
      repCounts: { ...prev.repCounts, [exerciseId]: 0 },
      lastRepEvent: null,
    }));
  }, []);

  const switchExercise = useCallback((exerciseId: ExerciseId) => {
    engineRef.current.switchExercise(exerciseId);
    setSnapshot((prev) => ({
      ...prev,
      activeExerciseId: exerciseId,
      activePhase: 'READY',
      feedbackText: 'Ready for movement',
    }));
  }, []);

  useEffect(() => {
    if (!active) return;

    let rafId = 0;
    const tick = (now: number) => {
      const pose = poseRef.current;
      if (pose && pose.timestamp !== lastPoseTimestampRef.current) {
        lastPoseTimestampRef.current = pose.timestamp;
        const next = engineRef.current.processPose(
          pose,
          confidenceThreshold,
          lockedExerciseId,
          countingEnabled
        );
        snapshotRef.current = next;

        const repTs = next.lastRepEvent?.timestamp ?? 0;
        const didRep = repTs > lastRepTimestampRef.current;
        if (didRep && next.lastRepEvent) {
          lastRepTimestampRef.current = repTs;
          onRepRef.current?.(next.lastRepEvent.exerciseId, next.lastRepEvent.count);
        }

        const swTs = next.autoSwitchEvent?.timestamp ?? 0;
        const didSwitch = swTs > lastSwitchTimestampRef.current && !lockedExerciseId;
        if (didSwitch && next.autoSwitchEvent) {
          lastSwitchTimestampRef.current = swTs;
          onSwitchRef.current?.(next.autoSwitchEvent.exerciseId);
        }

        // Push to React immediately on rep/switch, otherwise throttle to ~10 Hz
        if (didRep || didSwitch || now - lastUiPushRef.current >= 100) {
          lastUiPushRef.current = now;
          setSnapshot(next);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [active, poseRef, confidenceThreshold, lockedExerciseId, countingEnabled]);

  return {
    snapshot,
    snapshotRef,
    resetAll,
    resetExercise,
    switchExercise,
  };
}
