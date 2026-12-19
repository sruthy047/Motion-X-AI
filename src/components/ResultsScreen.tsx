import { Award, BarChart3, Home, RotateCcw } from 'lucide-react';
import type { WorkoutSessionRecord } from '../types';

interface ResultsScreenProps {
  record: WorkoutSessionRecord;
  personalBest: number;
  newlyUnlocked: string[];
  onStartAgain: () => void;
  onViewStats: () => void;
  onExit: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function ResultsScreen({
  record,
  personalBest,
  newlyUnlocked,
  onStartAgain,
  onViewStats,
  onExit,
}: ResultsScreenProps) {
  const modeTitle =
    record.mode === 'free'
      ? 'Free Mode Summary'
      : record.mode === 'challenge30'
        ? '30-Second Challenge Results'
        : `${record.routineName ?? 'Workout Routine'} Complete`;

  const isPersonalBest = record.totalReps > 0 && record.totalReps >= personalBest;

  return (
    <div className="animate-fade-in-up mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="glass-panel-strong neon-edge rounded-2xl p-6 sm:p-10">
        <div className="text-center">
          <div className="text-xs font-medium text-[#00FFD5]">
            {modeTitle}
            {isPersonalBest && ' · Personal Best'}
          </div>
          <div className="font-display mt-2 text-6xl font-bold text-[#ECF6FA] sm:text-7xl">
            {record.totalReps}
          </div>
          <div className="mt-1 text-sm text-[#98ACC0]">
            Total controlled repetitions completed
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-8 grid grid-cols-2 gap-4 border-y border-white/10 py-6 sm:grid-cols-4">
          <Kpi label="Exercises" value={String(record.exercisesPerformed.length)} />
          <Kpi label="Duration" value={formatDuration(record.durationSec)} />
          <Kpi
            label="Avg confidence"
            value={record.avgConfidence > 0 ? `${record.avgConfidence}%` : '—'}
          />
          <Kpi label="Personal best" value={`${personalBest} reps`} />
        </div>

        {/* Exercise Breakdown */}
        <div className="mt-8">
          <h2 className="mb-4 font-display text-2xl font-bold text-[#ECF6FA]">
            Exercise Breakdown
          </h2>
          {record.exercisesPerformed.length === 0 ? (
            <p className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-6 text-center text-sm text-[#98ACC0]">
              No full repetitions were recorded in this session. Step back so the camera sees your active joints and move through full range of motion.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {record.exercisesPerformed.map((item) => {
                const maxRep = Math.max(1, record.exercisesPerformed[0]?.reps ?? 1);
                return (
                  <div key={item.exerciseId} className="rounded-xl bg-white/[0.04] px-4 py-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-[#ECF6FA]">{item.name}</span>
                      <span className="font-telemetry font-semibold text-[#00FFD5]">
                        {item.reps} reps
                      </span>
                    </div>
                    <div className="stat-bar-track mt-2 h-1.5">
                      <div
                        className="stat-bar-fill h-full w-full"
                        style={{ transform: `scaleX(${item.reps / maxRep})` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Newly Unlocked Achievements */}
        {newlyUnlocked.length > 0 && (
          <div className="mt-7 rounded-xl border border-[#00FFD5]/35 bg-[#00FFD5]/10 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#00FFD5]">
              <Award className="h-4 w-4" />
              <span>Achievement badges unlocked</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#ECF6FA]">
              {newlyUnlocked.map((name) => (
                <span key={name}>{name}</span>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onStartAgain}
            className="teal-button inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Start Again</span>
          </button>

          <button
            type="button"
            onClick={onViewStats}
            className="secondary-button inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm"
          >
            <BarChart3 className="h-4 w-4" />
            <span>Statistics Dashboard</span>
          </button>

          <button
            type="button"
            onClick={onExit}
            className="secondary-button inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm"
          >
            <Home className="h-4 w-4" />
            <span>Back to Dashboard</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center">
      <div className="text-xs text-[#98ACC0]">{label}</div>
      <div className="font-telemetry mt-1 text-2xl font-semibold text-[#ECF6FA]">
        {value}
      </div>
    </div>
  );
}
