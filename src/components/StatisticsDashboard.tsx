import { ArrowLeft, BarChart3 } from 'lucide-react';
import type { ExerciseId, SessionStatsState } from '../types';
import { EXERCISE_MAP } from '../data/exercises';

interface StatisticsDashboardProps {
  stats: SessionStatsState;
  weeklyActivity: Array<{ label: string; reps: number; dateKey: string }>;
  onBack: () => void;
}

function formatTotalDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s}s`;
}

export function StatisticsDashboard({
  stats,
  weeklyActivity,
  onBack,
}: StatisticsDashboardProps) {
  const maxDayReps = Math.max(10, ...weeklyActivity.map((d) => d.reps));
  const topExercises = Object.entries(stats.personalBestByExercise)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .slice(0, 6);
  const maxExerciseBest = Math.max(10, ...topExercises.map(([, v]) => v ?? 0));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold text-[#ECF6FA] sm:text-5xl">
            Workout Statistics
          </h1>
          <p className="mt-1 text-sm text-[#98ACC0]">
            Saved locally in your browser. Webcam images and video recordings are never stored.
          </p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="secondary-button inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard</span>
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Total reps" value={stats.totalReps.toLocaleString()} accent />
        <StatCard label="Sessions" value={String(stats.totalSessions)} />
        <StatCard label="Best 30s" value={`${stats.bestChallengeReps}`} />
        <StatCard label="Best session" value={`${stats.bestSessionReps}`} />
        <StatCard label="Routines done" value={String(stats.completedRoutines)} />
        <StatCard label="Workout time" value={formatTotalDuration(stats.totalDurationSec)} />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Weekly Activity Bar Chart */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-7">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-[#ECF6FA]">
              Weekly Activity
            </h2>
            <span className="text-xs text-[#98ACC0]">Last 7 days (reps)</span>
          </div>

          <div className="flex h-52 items-end justify-between gap-3">
            {weeklyActivity.map((day) => {
              const heightPct = day.reps > 0 ? Math.max(8, (day.reps / maxDayReps) * 100) : 3;
              return (
                <div key={day.dateKey} className="flex flex-1 flex-col items-center gap-2">
                  <span className="font-telemetry text-[11px] text-[#98ACC0]">
                    {day.reps > 0 ? day.reps : ''}
                  </span>
                  <div className="flex h-36 w-full items-end">
                    <div
                      className="w-full rounded-t-lg transition-all duration-300"
                      style={{
                        height: `${heightPct}%`,
                        background:
                          day.reps > 0
                            ? 'linear-gradient(180deg, #00FFD5 0%, rgba(0, 255, 213, 0.35) 100%)'
                            : 'rgba(148, 163, 184, 0.14)',
                      }}
                    />
                  </div>
                  <span className="text-xs text-[#98ACC0]">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Personal Best by Exercise */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-5">
          <h2 className="mb-5 font-display text-2xl font-bold text-[#ECF6FA]">
            Personal Best by Exercise
          </h2>
          {topExercises.length === 0 ? (
            <div className="flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-white/15 text-center text-xs text-[#98ACC0]">
              <BarChart3 className="mb-2 h-6 w-6 text-[#00FFD5]/60" />
              <span>Complete a workout to track per-exercise personal bests.</span>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {topExercises.map(([id, best]) => (
                <div key={id}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-[#ECF6FA]">
                      {EXERCISE_MAP[id as ExerciseId]?.name ?? id}
                    </span>
                    <span className="font-telemetry font-semibold text-[#00FFD5]">
                      {best} reps
                    </span>
                  </div>
                  <div className="stat-bar-track h-1.5">
                    <div
                      className="stat-bar-fill h-full w-full"
                      style={{ transform: `scaleX(${(best ?? 0) / maxExerciseBest})` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Workout History Table */}
      <div className="glass-panel mt-8 overflow-hidden rounded-2xl">
        <div className="border-b border-white/10 px-6 py-4">
          <h2 className="font-display text-2xl font-bold text-[#ECF6FA]">
            Workout History
          </h2>
        </div>

        {stats.sessions.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-[#98ACC0]">
            No workouts recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 text-xs text-[#98ACC0]">
                <tr>
                  <th className="px-6 py-3 font-medium">Mode / Routine</th>
                  <th className="px-4 py-3 font-medium">Exercises</th>
                  <th className="px-4 py-3 font-medium text-right">Reps</th>
                  <th className="px-4 py-3 font-medium text-right">Duration</th>
                  <th className="px-4 py-3 font-medium text-right">Avg Conf</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {stats.sessions.slice(0, 15).map((row) => (
                  <tr key={row.id} className="hover:bg-white/[0.03]">
                    <td className="px-6 py-3 font-medium text-[#ECF6FA]">
                      {row.mode === 'free'
                        ? 'Free Mode'
                        : row.mode === 'challenge30'
                          ? '30-Second Challenge'
                          : row.routineName ?? 'Workout Routine'}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#98ACC0]">
                      {row.exercisesPerformed.length > 0
                        ? row.exercisesPerformed
                            .slice(0, 3)
                            .map((e) => `${e.name} (${e.reps})`)
                            .join(', ')
                        : '—'}
                    </td>
                    <td className="font-telemetry px-4 py-3 text-right font-semibold text-[#00FFD5]">
                      {row.totalReps}
                    </td>
                    <td className="font-telemetry px-4 py-3 text-right text-[#ECF6FA]">
                      {formatTotalDuration(row.durationSec)}
                    </td>
                    <td className="font-telemetry px-4 py-3 text-right text-[#98ACC0]">
                      {row.avgConfidence > 0 ? `${row.avgConfidence}%` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="glass-panel rounded-2xl p-4">
      <div className="text-xs text-[#98ACC0]">{label}</div>
      <div
        className={`font-telemetry mt-1 text-2xl font-semibold ${
          accent ? 'text-[#00FFD5]' : 'text-[#ECF6FA]'
        }`}
      >
        {value}
      </div>
    </div>
  );
}
