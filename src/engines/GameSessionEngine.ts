import type {
  AchievementDef,
  AppMode,
  ExerciseId,
  RecognitionSnapshot,
  RoutineId,
  WorkoutSessionRecord,
} from '../types';
import { EXERCISE_MAP } from '../data/exercises';
import { ROUTINE_MAP } from '../data/routines';

export const CHALLENGE_DURATION_SEC = 30;

export const ACHIEVEMENT_DEFINITIONS: AchievementDef[] = [
  {
    id: 'first-workout',
    title: 'First Rep Logged',
    description: 'Complete your first AI-tracked workout session.',
    metricLabel: '1 session',
    check: (s) => s.totalSessions >= 1,
  },
  {
    id: 'challenge-starter',
    title: '30-Second Finisher',
    description: 'Complete a 30-Second Challenge session with at least 10 controlled reps.',
    metricLabel: '10+ reps / 30s',
    check: (s) => s.bestChallengeReps >= 10,
  },
  {
    id: 'challenge-ace',
    title: 'Tempo Master',
    description: 'Reach 20 or more clean repetitions inside a single 30-Second Challenge.',
    metricLabel: '20+ reps / 30s',
    check: (s) => s.bestChallengeReps >= 20,
  },
  {
    id: 'routine-complete',
    title: 'Plan Finisher',
    description: 'Finish any guided Workout Routine end to end.',
    metricLabel: '1 routine',
    check: (s) => s.completedRoutines >= 1,
  },
  {
    id: 'century-reps',
    title: '100 Rep Club',
    description: 'Accumulate 100 total tracked repetitions across sessions.',
    metricLabel: '100 total reps',
    check: (s) => s.totalReps >= 100,
  },
  {
    id: 'variety-athlete',
    title: 'All-Rounder',
    description: 'Record completed repetitions in 4 or more distinct exercises.',
    metricLabel: '4 exercises',
    check: (s) => Object.keys(s.personalBestByExercise).length >= 4,
  },
  {
    id: 'five-sessions',
    title: 'Consistent Mover',
    description: 'Complete 5 total workout sessions in MotionX AI.',
    metricLabel: '5 sessions',
    check: (s) => s.totalSessions >= 5,
  },
  {
    id: 'routine-trio',
    title: 'Routine Specialist',
    description: 'Complete 3 full guided Workout Routines.',
    metricLabel: '3 routines',
    check: (s) => s.completedRoutines >= 3,
  },
];

export class GameSessionEngine {
  public static buildSessionRecord(params: {
    mode: AppMode;
    snapshot: RecognitionSnapshot;
    durationSec: number;
    routineId?: RoutineId;
    routineCompleted?: boolean;
  }): WorkoutSessionRecord {
    const exercisesPerformed = Object.entries(params.snapshot.repCounts)
      .filter(([, count]) => (count ?? 0) > 0)
      .map(([id, count]) => ({
        exerciseId: id as ExerciseId,
        name: EXERCISE_MAP[id as ExerciseId]?.name ?? id,
        reps: count ?? 0,
      }))
      .sort((a, b) => b.reps - a.reps);

    const avgConfidence =
      params.snapshot.confidenceSamples.length > 0
        ? Math.round(
            params.snapshot.confidenceSamples.reduce((a, b) => a + b, 0) /
              params.snapshot.confidenceSamples.length
          )
        : 0;

    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      mode: params.mode,
      routineId: params.routineId,
      routineName: params.routineId ? ROUTINE_MAP[params.routineId]?.name : undefined,
      totalReps: params.snapshot.totalReps,
      exercisesPerformed,
      durationSec: Math.max(1, Math.round(params.durationSec)),
      avgConfidence,
      routineCompleted: params.routineCompleted,
      timestamp: Date.now(),
    };
  }
}
