import type { RoutineDefinition, RoutineId } from '../types';

export const ROUTINES: RoutineDefinition[] = [
  {
    id: 'leg-day',
    name: 'Leg Day',
    subtitle: 'Lower body strength & balance',
    description:
      'Build controlled lower-body power through squats, alternating lunges, calf work, and standing leg curls.',
    difficulty: 'Intermediate',
    estimatedMinutes: 8,
    image: '/src/assets/images/routine_legs_card_1797702119813.jpg',
    exercises: [
      { exerciseId: 'squats', targetReps: 12, restSeconds: 20 },
      { exerciseId: 'reverse-lunges', targetReps: 10, restSeconds: 20 },
      { exerciseId: 'side-lunges', targetReps: 10, restSeconds: 20 },
      { exerciseId: 'calf-raises', targetReps: 15, restSeconds: 15 },
      { exerciseId: 'standing-knee-raises', targetReps: 14, restSeconds: 15 },
      { exerciseId: 'standing-leg-curls', targetReps: 12, restSeconds: 15 },
    ],
  },
  {
    id: 'shoulder-day',
    name: 'Shoulder Day',
    subtitle: 'Bodyweight stability & deltoids',
    description:
      'Sculpt shoulder control and upper-back posture with raises, presses, circles, and reverse flys—no equipment needed.',
    difficulty: 'Beginner',
    estimatedMinutes: 7,
    image: '/src/assets/images/routine_shoulders_card_1797702120595.jpg',
    exercises: [
      { exerciseId: 'lateral-raises', targetReps: 12, restSeconds: 15 },
      { exerciseId: 'front-raises', targetReps: 12, restSeconds: 15 },
      { exerciseId: 'shoulder-press', targetReps: 12, restSeconds: 20 },
      { exerciseId: 'shoulder-rolls', targetReps: 12, restSeconds: 10 },
      { exerciseId: 'arm-circles', targetReps: 14, restSeconds: 15 },
      { exerciseId: 'reverse-fly', targetReps: 12, restSeconds: 15 },
    ],
  },
  {
    id: 'arm-day',
    name: 'Arm Day',
    subtitle: 'Biceps, triceps & upper body tone',
    description:
      'Targeted upper-arm sequence combining curls, overhead extensions, arm circles, and controlled wall push-ups.',
    difficulty: 'All Levels',
    estimatedMinutes: 7,
    image: '/src/assets/images/mode_pose_master_1797699162866.jpg',
    exercises: [
      { exerciseId: 'bicep-curls', targetReps: 12, restSeconds: 15 },
      { exerciseId: 'alt-bicep-curls', targetReps: 14, restSeconds: 15 },
      { exerciseId: 'tricep-extensions', targetReps: 12, restSeconds: 20 },
      { exerciseId: 'arm-circles', targetReps: 14, restSeconds: 15 },
      { exerciseId: 'standing-arm-raises', targetReps: 12, restSeconds: 15 },
      { exerciseId: 'wall-pushups', targetReps: 10, restSeconds: 15 },
    ],
  },
  {
    id: 'core-strength',
    name: 'Core Strength',
    subtitle: 'Standing core & rotational stability',
    description:
      'Stay upright and camera-friendly with standing crunches, torso twists, side bends, and diagonal knee drives.',
    difficulty: 'Beginner',
    estimatedMinutes: 7,
    image: '/src/assets/images/routine_core_card_1797702120949.jpg',
    exercises: [
      { exerciseId: 'knee-to-elbow-crunches', targetReps: 14, restSeconds: 15 },
      { exerciseId: 'cross-body-crunches', targetReps: 14, restSeconds: 15 },
      { exerciseId: 'standing-knee-raises', targetReps: 14, restSeconds: 15 },
      { exerciseId: 'torso-twists', targetReps: 16, restSeconds: 15 },
      { exerciseId: 'side-bends', targetReps: 14, restSeconds: 15 },
      { exerciseId: 'cross-body-knee-raises', targetReps: 14, restSeconds: 15 },
    ],
  },
  {
    id: 'full-body-cardio',
    name: 'Full Body Blast Cardio',
    subtitle: 'Low-impact flow & endurance',
    description:
      'Elevate your heart rate smoothly using low-impact marching, step jacks, side steps, squats, and forward punches.',
    difficulty: 'All Levels',
    estimatedMinutes: 9,
    image: '/src/assets/images/mode_rhythm_motion_1797699163180.jpg',
    exercises: [
      { exerciseId: 'marching-in-place', targetReps: 20, restSeconds: 15 },
      { exerciseId: 'step-jacks', targetReps: 16, restSeconds: 20 },
      { exerciseId: 'standing-knee-raises', targetReps: 16, restSeconds: 15 },
      { exerciseId: 'alt-side-steps', targetReps: 16, restSeconds: 15 },
      { exerciseId: 'squats', targetReps: 12, restSeconds: 20 },
      { exerciseId: 'cross-body-crunches', targetReps: 14, restSeconds: 15 },
      { exerciseId: 'alt-forward-punches', targetReps: 20, restSeconds: 15 },
    ],
  },
];

export const ROUTINE_MAP: Record<RoutineId, RoutineDefinition> = ROUTINES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<RoutineId, RoutineDefinition>
);
