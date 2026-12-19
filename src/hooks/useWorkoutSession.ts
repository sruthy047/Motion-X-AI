import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AppMode,
  RoutineExerciseConfig,
  RoutineId,
  RoutineProgressState,
} from '../types';
import { RoutineEngine } from '../engines/RoutineEngine';
import { CHALLENGE_DURATION_SEC } from '../engines/GameSessionEngine';
import { soundEngine } from '../utils/audioUtils';

interface UseWorkoutSessionOptions {
  active: boolean;
  mode: AppMode;
  routineId: RoutineId | null;
  routineOverrides: RoutineExerciseConfig[] | null;
  onChallengeComplete: (elapsedSec: number) => void;
  onRoutineComplete: (elapsedSec: number) => void;
}

export function useWorkoutSession({
  active,
  mode,
  routineId,
  routineOverrides,
  onChallengeComplete,
  onRoutineComplete,
}: UseWorkoutSessionOptions) {
  const routineEngineRef = useRef(new RoutineEngine());
  const [countdownValue, setCountdownValue] = useState<number | null>(null);
  const [sessionStarted, setSessionStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [challengeRemainingSec, setChallengeRemainingSec] = useState(
    CHALLENGE_DURATION_SEC
  );
  const [routineState, setRoutineState] = useState<RoutineProgressState | null>(
    null
  );

  const onChallengeCompleteRef = useRef(onChallengeComplete);
  onChallengeCompleteRef.current = onChallengeComplete;
  const onRoutineCompleteRef = useRef(onRoutineComplete);
  onRoutineCompleteRef.current = onRoutineComplete;

  const elapsedRef = useRef(0);
  elapsedRef.current = elapsedSec;

  const initSession = useCallback(
    (targetMode: AppMode, targetRoutineId: RoutineId | null, overrides?: RoutineExerciseConfig[] | null) => {
      setPaused(false);
      setElapsedSec(0);
      setChallengeRemainingSec(CHALLENGE_DURATION_SEC);

      if (targetMode === 'routine' && targetRoutineId) {
        setRoutineState(
          routineEngineRef.current.createInitialState(
            targetRoutineId,
            overrides ?? undefined
          )
        );
        setSessionStarted(true);
        setCountdownValue(3);
        soundEngine.playCountdown(false);
      } else {
        setRoutineState(null);
        // Allow user to pick an exercise before clicking Start in Free Mode / 30-Second Challenge
        setSessionStarted(false);
        setCountdownValue(null);
      }
    },
    []
  );

  const startActiveSession = useCallback(() => {
    setPaused(false);
    setSessionStarted(true);
    if (mode === 'challenge30') {
      if (challengeRemainingSec <= 0) {
        setChallengeRemainingSec(CHALLENGE_DURATION_SEC);
      }
      setElapsedSec(0);
      setCountdownValue(3);
      soundEngine.playCountdown(false);
    } else {
      setCountdownValue(null);
    }
  }, [mode, challengeRemainingSec]);

  const resetActiveSession = useCallback(() => {
    setPaused(false);
    setElapsedSec(0);
    setChallengeRemainingSec(CHALLENGE_DURATION_SEC);
    setCountdownValue(null);
    setSessionStarted(false);
  }, []);

  // 3-second pre-session countdown
  useEffect(() => {
    if (!active || countdownValue === null) return;
    if (countdownValue === 0) {
      const t = window.setTimeout(() => setCountdownValue(null), 650);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => {
      const next = countdownValue - 1;
      setCountdownValue(next);
      soundEngine.playCountdown(next === 0);
    }, 950);
    return () => window.clearTimeout(t);
  }, [active, countdownValue]);

  // Main 1-second session timer tick
  useEffect(() => {
    if (!active || !sessionStarted || paused || countdownValue !== null) return;

    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);

      if (mode === 'challenge30') {
        setChallengeRemainingSec((prev) => {
          const next = Math.max(0, prev - 1);
          if (next <= 3 && next > 0) soundEngine.playCountdown(false);
          if (next === 0) {
            soundEngine.playLevelUp();
            window.setTimeout(
              () => onChallengeCompleteRef.current(CHALLENGE_DURATION_SEC),
              120
            );
          }
          return next;
        });
      }

      if (mode === 'routine') {
        setRoutineState((prev) => {
          if (!prev || !prev.inRest || prev.routineFinished) return prev;
          const nextRest = prev.restRemainingSec - 1;
          if (nextRest <= 0) {
            soundEngine.playCountdown(true);
            return routineEngineRef.current.proceedToNextExercise(prev);
          }
          if (nextRest <= 3) soundEngine.playCountdown(false);
          return { ...prev, restRemainingSec: nextRest };
        });
      }
    }, 1000);

    return () => window.clearInterval(id);
  }, [active, sessionStarted, paused, countdownValue, mode]);

  const registerRoutineRep = useCallback((countForCurrentExercise: number) => {
    setRoutineState((prev) => {
      if (!prev || prev.inRest || prev.routineFinished) return prev;
      const updated = { ...prev, currentExerciseReps: countForCurrentExercise };
      if (countForCurrentExercise >= prev.targetReps) {
        soundEngine.playLevelUp();
        const advanced = routineEngineRef.current.advanceAfterComplete(updated);
        if (advanced.routineFinished) {
          window.setTimeout(
            () => onRoutineCompleteRef.current(elapsedRef.current + 1),
            180
          );
        }
        return advanced;
      }
      return updated;
    });
  }, []);

  const skipRoutineExercise = useCallback(() => {
    setRoutineState((prev) => {
      if (!prev) return null;
      const next = routineEngineRef.current.skipCurrentExercise(prev);
      if (next.routineFinished) {
        window.setTimeout(
          () => onRoutineCompleteRef.current(elapsedRef.current),
          120
        );
      }
      return next;
    });
  }, []);

  const repeatRoutineExercise = useCallback(() => {
    setRoutineState((prev) => {
      if (!prev) return null;
      return routineEngineRef.current.repeatCurrentExercise(prev);
    });
  }, []);

  const skipRest = useCallback(() => {
    setRoutineState((prev) => {
      if (!prev || !prev.inRest) return prev;
      return routineEngineRef.current.proceedToNextExercise(prev);
    });
  }, []);

  // Re-initialize safely when routine overrides change before starting
  useEffect(() => {
    if (mode === 'routine' && routineId && !active) {
      setRoutineState(
        routineEngineRef.current.createInitialState(
          routineId,
          routineOverrides ?? undefined
        )
      );
    }
  }, [mode, routineId, routineOverrides, active]);

  return {
    countdownValue,
    sessionStarted,
    paused,
    setPaused,
    elapsedSec,
    challengeRemainingSec,
    routineState,
    initSession,
    startActiveSession,
    resetActiveSession,
    registerRoutineRep,
    skipRoutineExercise,
    repeatRoutineExercise,
    skipRest,
  };
}
