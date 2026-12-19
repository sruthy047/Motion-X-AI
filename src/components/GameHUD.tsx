import {
  Camera,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AppMode, RecognitionSnapshot, RoutineProgressState } from '../types';
import { EXERCISE_MAP } from '../data/exercises';
import { ROUTINE_MAP } from '../data/routines';
import { CountdownTimer } from './CountdownTimer';
import { CHALLENGE_DURATION_SEC } from '../engines/GameSessionEngine';

interface GameHUDProps {
  mode: AppMode;
  snapshot: RecognitionSnapshot;
  elapsedSec: number;
  challengeRemainingSec: number;
  routineState: RoutineProgressState | null;
  fps: number;
  cameraActive: boolean;
  trackingActive: boolean;
  paused: boolean;
  soundEnabled: boolean;
  onTogglePause: () => void;
  onRestart?: () => void;
  onToggleSound: () => void;
  onEndSession: () => void;
  onExit: () => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function GameHUD({
  mode,
  snapshot,
  elapsedSec,
  challengeRemainingSec,
  routineState,
  fps,
  cameraActive,
  trackingActive,
  paused,
  soundEnabled,
  onTogglePause,
  onRestart,
  onToggleSound,
  onEndSession,
  onExit,
}: GameHUDProps) {
  const modeLabel =
    mode === 'free'
      ? 'Free Mode'
      : mode === 'challenge30'
        ? '30-Second Challenge'
        : routineState
          ? ROUTINE_MAP[routineState.routineId]?.name ?? 'Workout Routine'
          : 'Workout Routine';

  const activeExerciseName = snapshot.activeExerciseId
    ? EXERCISE_MAP[snapshot.activeExerciseId]?.shortName
    : snapshot.statusText;

  const activeExerciseCount = snapshot.activeExerciseId
    ? snapshot.repCounts[snapshot.activeExerciseId] ?? 0
    : 0;

  return (
    <div className="hud-surface flex flex-wrap items-center justify-between gap-4 rounded-2xl px-4 py-3 sm:px-5">
      {/* Left: Active exercise + reps + timer */}
      <div className="flex flex-wrap items-center gap-5">
        {mode === 'challenge30' && (
          <CountdownTimer
            remainingSec={challengeRemainingSec}
            totalSec={CHALLENGE_DURATION_SEC}
            label="sec"
            size={68}
          />
        )}

        <div>
          <div className="text-[11px] font-medium text-[#98ACC0]">
            {modeLabel}
            {mode !== 'challenge30' && (
              <>
                {' '}
                · <span className="font-telemetry">{formatClock(elapsedSec)}</span>
              </>
            )}
          </div>
          <div className="font-display text-2xl font-bold leading-tight text-[#ECF6FA] sm:text-3xl">
            {activeExerciseName}
          </div>
          <div className="text-[11px] text-[#00FFD5]">
            Phase: {snapshot.activePhase.replace(/_/g, ' ').toLowerCase()} ·{' '}
            {snapshot.confidence}% conf
          </div>
        </div>

        <div className="h-10 w-px bg-white/10" aria-hidden="true" />

        <div>
          <div className="text-[11px] text-[#98ACC0]">
            {mode === 'routine' && routineState ? 'Target progress' : 'Current / Total'}
          </div>
          {mode === 'routine' && routineState ? (
            <div className="font-telemetry text-2xl font-bold text-[#00FFD5]">
              {routineState.currentExerciseReps} / {routineState.targetReps}
            </div>
          ) : (
            <div className="font-telemetry flex items-baseline gap-2 text-2xl font-bold">
              <span className="text-[#00FFD5]">{activeExerciseCount}</span>
              <span className="text-sm font-normal text-[#98ACC0]">
                / {snapshot.totalReps} total
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Right: live status + controls */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="mr-2 hidden items-center gap-2.5 text-xs text-[#98ACC0] xl:flex">
          <span className="inline-flex items-center gap-1">
            <Camera className="h-3.5 w-3.5 text-[#00FFD5]" />
            {cameraActive ? 'On' : 'Off'}
          </span>
          <span aria-hidden="true">·</span>
          <span className={trackingActive ? 'text-[#00FFD5]' : 'text-[#FFB020]'}>
            {trackingActive ? 'AI tracking active' : 'Step in view'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-telemetry">{fps} FPS</span>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
          className="secondary-button inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
        >
          {soundEnabled ? (
            <Volume2 className="h-4 w-4" />
          ) : (
            <VolumeX className="h-4 w-4" />
          )}
        </button>

        <button
          type="button"
          onClick={onTogglePause}
          className="secondary-button inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-medium"
        >
          {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          <span>{paused ? 'Resume' : 'Pause'}</span>
        </button>

        {onRestart && mode === 'challenge30' && (
          <button
            type="button"
            onClick={onRestart}
            aria-label="Restart challenge"
            className="secondary-button inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onEndSession}
          className="teal-button inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-xs"
        >
          <Square className="h-3.5 w-3.5" />
          <span>End Session</span>
        </button>

        <button
          type="button"
          onClick={onExit}
          aria-label="Exit to dashboard"
          className="secondary-button inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
