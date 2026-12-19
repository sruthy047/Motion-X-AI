import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  Minus,
  Play,
  Plus,
} from 'lucide-react';
import { useState } from 'react';
import type {
  RoutineDefinition,
  RoutineExerciseConfig,
  RoutineId,
} from '../types';
import { ROUTINES } from '../data/routines';
import { EXERCISE_MAP } from '../data/exercises';

interface RoutineSelectorProps {
  selectedRoutine: RoutineDefinition | null;
  previewOverrides: RoutineExerciseConfig[] | null;
  onViewRoutine: (id: RoutineId) => void;
  onStartRoutineDirect: (id: RoutineId) => void;
  onUpdateOverrides: (overrides: RoutineExerciseConfig[]) => void;
  onStartPreviewedRoutine: () => void;
  onBackToRoutines: () => void;
  onBackToDashboard: () => void;
}

export function RoutineSelector({
  selectedRoutine,
  previewOverrides,
  onViewRoutine,
  onStartRoutineDirect,
  onUpdateOverrides,
  onStartPreviewedRoutine,
  onBackToRoutines,
  onBackToDashboard,
}: RoutineSelectorProps) {
  if (selectedRoutine && previewOverrides) {
    const adjustItem = (
      index: number,
      field: 'targetReps' | 'restSeconds',
      delta: number
    ) => {
      const next = previewOverrides.map((item, idx) => {
        if (idx !== index) return item;
        if (field === 'targetReps') {
          return {
            ...item,
            targetReps: Math.max(4, Math.min(40, item.targetReps + delta)),
          };
        }
        return {
          ...item,
          restSeconds: Math.max(0, Math.min(60, item.restSeconds + delta)),
        };
      });
      onUpdateOverrides(next);
    };

    const totalTargetReps = previewOverrides.reduce(
      (sum, item) => sum + item.targetReps,
      0
    );

    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToRoutines}
            className="secondary-button inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>All Routines</span>
          </button>

          <button
            type="button"
            onClick={onStartPreviewedRoutine}
            className="teal-button inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm"
          >
            <Play className="h-4 w-4" />
            <span>Start {selectedRoutine.name}</span>
          </button>
        </div>

        {/* Routine Header Summary */}
        <div className="glass-panel-strong overflow-hidden rounded-2xl">
          <div className="grid grid-cols-1 items-stretch md:grid-cols-12">
            <div className="relative aspect-[4/3] bg-[#08101E] md:col-span-4 md:aspect-auto">
              <img
                src={selectedRoutine.image}
                alt={selectedRoutine.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover opacity-90"
              />
            </div>
            <div className="flex flex-col justify-center p-6 sm:p-8 md:col-span-8">
              <div className="text-xs font-medium text-[#00FFD5]">
                {selectedRoutine.difficulty} · {previewOverrides.length} exercises · ~
                {selectedRoutine.estimatedMinutes} min · {totalTargetReps} total reps
              </div>
              <h1 className="mt-1.5 font-display text-4xl font-bold text-[#ECF6FA] sm:text-5xl">
                {selectedRoutine.name}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#98ACC0]">
                {selectedRoutine.description}
              </p>
              <p className="mt-3 text-xs text-[#98ACC0]">
                Adjust repetition targets and rest periods below before launching camera calibration.
              </p>
            </div>
          </div>
        </div>

        {/* Exercise Sequence List */}
        <div className="mt-8 flex flex-col gap-3.5">
          {previewOverrides.map((item, idx) => {
            const ex = EXERCISE_MAP[item.exerciseId];
            const reliabilityLabel =
              ex.reliability === 'high'
                ? 'High reliability'
                : ex.reliability === 'moderate'
                  ? 'Good reliability'
                  : 'Camera angle dependent';

            return (
              <div
                key={`${item.exerciseId}-${idx}`}
                className="glass-panel grid grid-cols-1 items-center gap-4 rounded-2xl p-5 lg:grid-cols-12"
              >
                <div className="lg:col-span-7">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#98ACC0]">
                    <span className="font-telemetry font-semibold text-[#00FFD5]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{ex.targetMuscle}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`inline-flex items-center gap-1 ${
                        ex.reliability === 'high'
                          ? 'text-[#00FFD5]'
                          : ex.reliability === 'camera-dependent'
                            ? 'text-[#FFB020]'
                            : 'text-[#C2D4E3]'
                      }`}
                    >
                      {ex.reliability === 'high' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <AlertCircle className="h-3.5 w-3.5" />
                      )}
                      {reliabilityLabel}
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-2xl font-bold text-[#ECF6FA]">
                    {ex.name}
                  </h3>
                  <p className="mt-1 text-sm text-[#C2D4E3]">{ex.instructions}</p>
                  <p className="mt-1 text-xs text-[#98ACC0]">
                    Camera guide: {ex.cameraTip} · {ex.repRule}
                  </p>
                </div>

                {/* Adjustable Target Reps & Rest */}
                <div className="flex flex-wrap items-center gap-4 lg:col-span-5 lg:justify-end">
                  <div className="rounded-xl bg-white/5 px-3 py-2">
                    <div className="text-[11px] text-[#98ACC0]">Target reps</div>
                    <div className="mt-1 flex items-center gap-2.5">
                      <button
                        type="button"
                        aria-label={`Decrease reps for ${ex.name}`}
                        onClick={() => adjustItem(idx, 'targetReps', -2)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-[#ECF6FA] hover:bg-[#00FFD5] hover:text-[#041310]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="font-telemetry w-7 text-center text-sm font-semibold text-[#ECF6FA]">
                        {item.targetReps}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase reps for ${ex.name}`}
                        onClick={() => adjustItem(idx, 'targetReps', 2)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-[#ECF6FA] hover:bg-[#00FFD5] hover:text-[#041310]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl bg-white/5 px-3 py-2">
                    <div className="text-[11px] text-[#98ACC0]">Rest after</div>
                    <div className="mt-1 flex items-center gap-2.5">
                      <button
                        type="button"
                        aria-label={`Decrease rest after ${ex.name}`}
                        onClick={() => adjustItem(idx, 'restSeconds', -5)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-[#ECF6FA] hover:bg-[#00FFD5] hover:text-[#041310]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="font-telemetry w-9 text-center text-sm font-semibold text-[#ECF6FA]">
                        {item.restSeconds}s
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase rest after ${ex.name}`}
                        onClick={() => adjustItem(idx, 'restSeconds', 5)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-[#ECF6FA] hover:bg-[#00FFD5] hover:text-[#041310]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold text-[#ECF6FA] sm:text-5xl">
            Workout Routines
          </h1>
          <p className="mt-1 text-sm text-[#98ACC0]">
            Five standing bodyweight programs designed for smooth webcam tracking with no equipment needed.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToDashboard}
          className="secondary-button inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {ROUTINES.map((routine) => (
          <RoutineCard
            key={routine.id}
            routine={routine}
            onView={() => onViewRoutine(routine.id)}
            onStart={() => onStartRoutineDirect(routine.id)}
          />
        ))}
      </div>
    </div>
  );
}

function RoutineCard({
  routine,
  onView,
  onStart,
}: {
  routine: RoutineDefinition;
  onView: () => void;
  onStart: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <article className="mode-card-premium group flex h-full flex-col">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#070D19]">
        {!imgFailed && (
          <img
            src={routine.image}
            alt={routine.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105"
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09101D] via-[#09101D]/20 to-transparent"
        />
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="text-xs text-[#98ACC0]">
            {routine.difficulty} · {routine.exercises.length} exercises · ~
            {routine.estimatedMinutes} min
          </div>
          <h3 className="mt-1 font-display text-3xl font-bold text-[#ECF6FA] group-hover:text-[#00FFD5]">
            {routine.name}
          </h3>
          <p className="mt-1 text-sm font-medium text-[#CFE2F0]">
            {routine.subtitle}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[#98ACC0]">
            {routine.description}
          </p>
        </div>

        <div className="mt-5 flex items-center gap-2.5 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={onView}
            className="secondary-button inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>View Routine</span>
          </button>
          <button
            type="button"
            onClick={onStart}
            className="teal-button inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Start Routine</span>
          </button>
        </div>
      </div>
    </article>
  );
}
