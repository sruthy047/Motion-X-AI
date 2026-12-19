import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AchievementState,
  AppSettings,
  SessionStatsState,
  WorkoutSessionRecord,
} from '../types';
import { ACHIEVEMENT_DEFINITIONS } from '../engines/GameSessionEngine';

const STATS_KEY = 'motionx_ai_workout_stats_v2';
const SETTINGS_KEY = 'motionx_ai_workout_settings_v2';

const DEFAULT_STATS: SessionStatsState = {
  totalSessions: 0,
  totalReps: 0,
  bestChallengeReps: 0,
  bestSessionReps: 0,
  completedRoutines: 0,
  totalDurationSec: 0,
  averageConfidence: 0,
  personalBestByExercise: {},
  sessions: [],
  unlockedAchievements: {},
};

const DEFAULT_SETTINGS: AppSettings = {
  mirrored: true,
  soundEnabled: true,
  confidenceThreshold: 0.35,
  showSkeleton: true,
  reducedMotion:
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  defaultRestSec: 15,
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

export function useSessionStats() {
  const [stats, setStats] = useState<SessionStatsState>(() =>
    loadJson(STATS_KEY, DEFAULT_STATS)
  );
  const [settings, setSettings] = useState<AppSettings>(() =>
    loadJson(SETTINGS_KEY, DEFAULT_SETTINGS)
  );

  useEffect(() => {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch {
      // Ignore quota errors
    }
  }, [stats]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore quota errors
    }
  }, [settings]);

  const recordSession = useCallback((record: WorkoutSessionRecord): string[] => {
    const newlyUnlocked: string[] = [];

    setStats((prev) => {
      const sessions = [record, ...prev.sessions].slice(0, 60);
      const totalSessions = prev.totalSessions + 1;
      const totalReps = prev.totalReps + record.totalReps;
      const bestSessionReps = Math.max(prev.bestSessionReps, record.totalReps);
      const bestChallengeReps =
        record.mode === 'challenge30'
          ? Math.max(prev.bestChallengeReps, record.totalReps)
          : prev.bestChallengeReps;
      const completedRoutines =
        prev.completedRoutines + (record.routineCompleted ? 1 : 0);
      const totalDurationSec = prev.totalDurationSec + record.durationSec;

      const avgConfSum =
        prev.averageConfidence * prev.totalSessions + record.avgConfidence;
      const averageConfidence = Math.round(avgConfSum / totalSessions);

      const personalBestByExercise = { ...prev.personalBestByExercise };
      for (const ex of record.exercisesPerformed) {
        const currentBest = personalBestByExercise[ex.exerciseId] ?? 0;
        if (ex.reps > currentBest) {
          personalBestByExercise[ex.exerciseId] = ex.reps;
        }
      }

      const next: SessionStatsState = {
        totalSessions,
        totalReps,
        bestChallengeReps,
        bestSessionReps,
        completedRoutines,
        totalDurationSec,
        averageConfidence,
        personalBestByExercise,
        sessions,
        unlockedAchievements: { ...prev.unlockedAchievements },
      };

      const now = Date.now();
      for (const def of ACHIEVEMENT_DEFINITIONS) {
        if (!next.unlockedAchievements[def.id] && def.check(next)) {
          next.unlockedAchievements[def.id] = now;
          newlyUnlocked.push(def.title);
        }
      }

      return next;
    });

    return newlyUnlocked;
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetStats = useCallback(() => {
    setStats(DEFAULT_STATS);
  }, []);

  const achievements: AchievementState[] = useMemo(
    () =>
      ACHIEVEMENT_DEFINITIONS.map((def) => ({
        ...def,
        unlockedAt: stats.unlockedAchievements[def.id] ?? null,
      })),
    [stats.unlockedAchievements]
  );

  // Weekly activity totals for last 7 days
  const weeklyActivity = useMemo(() => {
    const days: Array<{ label: string; reps: number; dateKey: string }> = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      days.push({
        label: d.toLocaleDateString(undefined, { weekday: 'short' }),
        reps: 0,
        dateKey: key,
      });
    }

    for (const s of stats.sessions) {
      const key = new Date(s.timestamp).toISOString().slice(0, 10);
      const bucket = days.find((d) => d.dateKey === key);
      if (bucket) bucket.reps += s.totalReps;
    }

    return days;
  }, [stats.sessions]);

  return {
    stats,
    settings,
    achievements,
    weeklyActivity,
    recordSession,
    updateSettings,
    resetStats,
  };
}
