import type { RoutineExerciseConfig, RoutineId, RoutineProgressState } from '../types';
import { ROUTINE_MAP } from '../data/routines';

export class RoutineEngine {
  public createInitialState(
    routineId: RoutineId,
    overrides?: RoutineExerciseConfig[]
  ): RoutineProgressState {
    const def = ROUTINE_MAP[routineId];
    const items = overrides && overrides.length > 0 ? overrides : def.exercises.map((e) => ({ ...e }));

    return {
      routineId,
      currentIndex: 0,
      completedIndices: [],
      skippedIndices: [],
      currentExerciseReps: 0,
      targetReps: items[0]?.targetReps ?? 10,
      restRemainingSec: 0,
      inRest: false,
      routineFinished: false,
      overrides: items,
    };
  }

  public advanceAfterComplete(state: RoutineProgressState): RoutineProgressState {
    const completedIndices = state.completedIndices.includes(state.currentIndex)
      ? state.completedIndices
      : [...state.completedIndices, state.currentIndex];

    const nextIndex = state.currentIndex + 1;
    if (nextIndex >= state.overrides.length) {
      return {
        ...state,
        completedIndices,
        inRest: false,
        restRemainingSec: 0,
        routineFinished: true,
      };
    }

    const restSec = state.overrides[state.currentIndex]?.restSeconds ?? 15;
    return {
      ...state,
      completedIndices,
      inRest: restSec > 0,
      restRemainingSec: restSec,
      currentIndex: restSec > 0 ? state.currentIndex : nextIndex,
      targetReps:
        restSec > 0
          ? state.targetReps
          : state.overrides[nextIndex]?.targetReps ?? 10,
      currentExerciseReps: 0,
    };
  }

  public proceedToNextExercise(state: RoutineProgressState): RoutineProgressState {
    const nextIndex = state.currentIndex + 1;
    if (nextIndex >= state.overrides.length) {
      return {
        ...state,
        inRest: false,
        restRemainingSec: 0,
        routineFinished: true,
      };
    }

    return {
      ...state,
      currentIndex: nextIndex,
      targetReps: state.overrides[nextIndex]?.targetReps ?? 10,
      currentExerciseReps: 0,
      inRest: false,
      restRemainingSec: 0,
    };
  }

  public skipCurrentExercise(state: RoutineProgressState): RoutineProgressState {
    const skippedIndices = state.skippedIndices.includes(state.currentIndex)
      ? state.skippedIndices
      : [...state.skippedIndices, state.currentIndex];
    const nextIndex = state.currentIndex + 1;

    if (nextIndex >= state.overrides.length) {
      return {
        ...state,
        skippedIndices,
        inRest: false,
        restRemainingSec: 0,
        routineFinished: true,
      };
    }

    return {
      ...state,
      skippedIndices,
      currentIndex: nextIndex,
      targetReps: state.overrides[nextIndex]?.targetReps ?? 10,
      currentExerciseReps: 0,
      inRest: false,
      restRemainingSec: 0,
    };
  }

  public repeatCurrentExercise(state: RoutineProgressState): RoutineProgressState {
    return {
      ...state,
      completedIndices: state.completedIndices.filter((i) => i !== state.currentIndex),
      currentExerciseReps: 0,
      inRest: false,
      restRemainingSec: 0,
    };
  }
}
