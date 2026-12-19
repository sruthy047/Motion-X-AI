import { Award, BarChart3, Camera, Settings2, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import type { AppMode, SessionStatsState } from '../types';
import type { CameraStatus } from '../hooks/useWebcam';
import { ModeSelector } from './ModeSelector';

interface DashboardProps {
  stats: SessionStatsState;
  cameraStatus: CameraStatus;
  unlockedCount: number;
  totalAchievements: number;
  onSelectMode: (mode: AppMode) => void;
  onNavigate: (screen: 'statistics' | 'achievements' | 'settings') => void;
}

const HERO_IMAGE = '/src/assets/images/hero_arena_backdrop_1797699162121.jpg';

function formatTotalTime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return `${mins}m ${rem}s`;
}

export function Dashboard({
  stats,
  cameraStatus,
  unlockedCount,
  totalAchievements,
  onSelectMode,
  onNavigate,
}: DashboardProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const cameraStatusLabel =
    cameraStatus === 'active'
      ? 'Camera active'
      : cameraStatus === 'denied'
        ? 'Camera permission blocked'
        : 'Camera activates on session start';

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:pt-8">
      {/* Cinematic Hero Header */}
      <section className="hero-frame bg-[#080F1D]">
        {!heroImgFailed && (
          <img
            src={HERO_IMAGE}
            alt="MotionX AI futuristic workout arena"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover opacity-50"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#060A12]/95 via-[#070E1A]/80 to-[#060A12]/45"
        />

        <div className="relative z-10 grid grid-cols-1 items-center gap-8 px-6 py-10 sm:px-10 sm:py-12 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5 text-[#00FFD5]">
                <Camera className="h-3.5 w-3.5" />
                {cameraStatusLabel}
              </span>
              <span aria-hidden="true" className="text-[#6C8094]">
                ·
              </span>
              <span className="text-[#98ACC0]">
                On-device MoveNet keypoints + temporal exercise engine
              </span>
            </div>

            <h1 className="mt-3 font-display text-5xl font-bold leading-[0.98] tracking-tight text-[#ECF6FA] sm:text-6xl lg:text-7xl">
              MotionX AI Workout Arena
            </h1>

            <p className="mt-3.5 max-w-2xl text-base leading-relaxed text-[#C2D4E3]">
              Real-time browser-based exercise recognition and repetition counting across 26 standing movements—built for controlled, camera-friendly home workouts.
            </p>
          </div>

          <div className="lg:col-span-4">
            <div className="glass-panel-strong rounded-2xl p-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs font-medium text-[#98ACC0]">
                  Workout summary
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('statistics')}
                  className="text-xs font-medium text-[#00FFD5] hover:underline"
                >
                  Open dashboard
                </button>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-[#98ACC0]">Total reps</div>
                  <div className="font-telemetry mt-0.5 text-2xl font-semibold text-[#00FFD5]">
                    {stats.totalReps.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#98ACC0]">Best 30s</div>
                  <div className="font-telemetry mt-0.5 text-2xl font-semibold text-[#ECF6FA]">
                    {stats.bestChallengeReps}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#98ACC0]">Sessions</div>
                  <div className="font-telemetry mt-0.5 text-xl font-semibold text-[#ECF6FA]">
                    {stats.totalSessions}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#98ACC0]">Total time</div>
                  <div className="font-telemetry mt-0.5 text-xl font-semibold text-[#ECF6FA]">
                    {formatTotalTime(stats.totalDurationSec)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Three Primary Modes */}
      <section className="mt-10">
        <div className="mb-6">
          <h2 className="font-display text-3xl font-bold text-[#ECF6FA] sm:text-4xl">
            Choose Your Mode
          </h2>
          <p className="mt-1 text-sm text-[#98ACC0]">
            Move naturally in Free Mode, race the clock responsibly in 30-Second Challenge, or follow a structured Workout Routine.
          </p>
        </div>

        <ModeSelector
          bestChallengeReps={stats.bestChallengeReps}
          completedRoutines={stats.completedRoutines}
          onSelectMode={onSelectMode}
        />
      </section>

      {/* Utility Navigation Strip */}
      <section className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate('statistics')}
          className="glass-panel group rounded-2xl p-5 text-left transition-colors hover:border-[#00FFD5]/45"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-[#ECF6FA] group-hover:text-[#00FFD5]">
            <BarChart3 className="h-4 w-4 text-[#00FFD5]" />
            <span>Statistics & History</span>
          </div>
          <p className="mt-1 text-xs text-[#98ACC0]">
            Weekly activity, personal bests, and full exercise breakdowns
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('achievements')}
          className="glass-panel group rounded-2xl p-5 text-left transition-colors hover:border-[#00FFD5]/45"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-[#ECF6FA] group-hover:text-[#00FFD5]">
            <Award className="h-4 w-4 text-[#00FFD5]" />
            <span>Achievements</span>
          </div>
          <p className="mt-1 text-xs text-[#98ACC0]">
            {unlockedCount} of {totalAchievements} milestones unlocked
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="glass-panel group rounded-2xl p-5 text-left transition-colors hover:border-[#00FFD5]/45"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-[#ECF6FA] group-hover:text-[#00FFD5]">
            <Settings2 className="h-4 w-4 text-[#00FFD5]" />
            <span>Settings & Calibration</span>
          </div>
          <p className="mt-1 text-xs text-[#98ACC0]">
            Skeleton visibility, confidence filter, sound, and reduced motion
          </p>
        </button>
      </section>

      <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-[#98ACC0]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#00FFD5]" />
          <span>
            MoveNet extracts body keypoints locally inside your browser. No video frames or recordings are ever stored or uploaded.
          </span>
        </div>
        <span>Move with control and rest whenever needed</span>
      </footer>
    </div>
  );
}
