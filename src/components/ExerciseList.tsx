import {
  Activity,
  ArrowDownUp,
  ArrowLeftRight,
  ArrowUp,
  ArrowUpCircle,
  Dumbbell,
  Flame,
  Footprints,
  Move,
  MoveHorizontal,
  Repeat,
  RotateCw,
  Shuffle,
  TrendingUp,
  Zap,
} from 'lucide-react';
import type { ExerciseId, RecognitionSnapshot } from '../types';

export interface FlatExerciseOption {
  id: ExerciseId;
  label: string;
  icon: typeof Activity;
}

export const SELECTABLE_EXERCISES: FlatExerciseOption[] = [
  { id: 'squats', label: 'Squats', icon: ArrowDownUp },
  { id: 'reverse-lunges', label: 'Reverse Lunges', icon: Footprints },
  { id: 'side-lunges', label: 'Side Lunges', icon: ArrowLeftRight },
  { id: 'calf-raises', label: 'Calf Raises', icon: ArrowUp },
  { id: 'standing-knee-raises', label: 'Knee Raises', icon: TrendingUp },
  { id: 'lateral-raises', label: 'Lateral Raises', icon: MoveHorizontal },
  { id: 'front-raises', label: 'Front Raises', icon: ArrowUpCircle },
  { id: 'shoulder-press', label: 'Shoulder Press', icon: Dumbbell },
  { id: 'arm-circles', label: 'Arm Circles', icon: RotateCw },
  { id: 'bicep-curls', label: 'Bicep Curls', icon: Dumbbell },
  { id: 'alt-bicep-curls', label: 'Alternating Bicep Curls', icon: Repeat },
  { id: 'tricep-extensions', label: 'Tricep Extensions', icon: Zap },
  { id: 'reverse-fly', label: 'Reverse Fly', icon: Move },
  { id: 'side-bends', label: 'Standing Side Bends', icon: ArrowLeftRight },
  { id: 'torso-twists', label: 'Standing Torso Twists', icon: Shuffle },
  { id: 'cross-body-crunches', label: 'Cross-Body Crunches', icon: Flame },
  { id: 'knee-to-elbow-crunches', label: 'Knee-to-Elbow Crunches', icon: Activity },
  { id: 'marching-in-place', label: 'Marching in Place', icon: Footprints },
  { id: 'step-jacks', label: 'Low-Impact Step Jacks', icon: Flame },
  { id: 'alt-side-steps', label: 'Side Steps', icon: MoveHorizontal },
  { id: 'alt-forward-punches', label: 'Alternating Forward Punches', icon: Zap },
];

interface ExerciseListProps {
  snapshot: RecognitionSnapshot;
  selectedExerciseId: ExerciseId;
  onSelectExercise: (exerciseId: ExerciseId) => void;
}

export function ExerciseList({
  snapshot,
  selectedExerciseId,
  onSelectExercise,
}: ExerciseListProps) {
  return (
    <aside
      aria-label="Exercise list"
      className="glass-panel flex h-full max-h-[600px] flex-col overflow-hidden rounded-2xl p-2.5 lg:max-h-[640px]"
    >
      <div className="flex flex-1 flex-col gap-1.5 overflow-y-auto pr-1">
        {SELECTABLE_EXERCISES.map((ex) => {
          const isSelected = selectedExerciseId === ex.id;
          const count = snapshot.repCounts[ex.id] ?? 0;
          const Icon = ex.icon;

          return (
            <button
              key={ex.id}
              type="button"
              onClick={() => onSelectExercise(ex.id)}
              aria-pressed={isSelected}
              className={`group flex w-full shrink-0 items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all duration-150 ${
                isSelected
                  ? 'border-[#00FFD5] bg-[#00FFD5] text-[#041310] shadow-[0_0_22px_rgba(0,255,213,0.4)]'
                  : 'border-white/10 bg-[#0A1323]/80 text-[#ECF6FA] hover:border-[#00FFD5]/55 hover:bg-[#00FFD5]/10'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isSelected
                      ? 'text-[#041310]'
                      : 'text-[#00FFD5] group-hover:text-[#3DFFE0]'
                  }`}
                />
                <span className="truncate text-xs font-semibold sm:text-[13px]">
                  {ex.label}
                </span>
              </span>

              <span
                className={`font-telemetry shrink-0 whitespace-nowrap text-xs font-bold ${
                  isSelected
                    ? 'text-[#041310]'
                    : count > 0
                      ? 'text-[#00FFD5]'
                      : 'text-[#98ACC0]'
                }`}
              >
                {count} reps
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
