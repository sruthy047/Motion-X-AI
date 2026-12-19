export type AppMode = 'free' | 'challenge30' | 'routine';

export type RoutineId =
  | 'leg-day'
  | 'shoulder-day'
  | 'arm-day'
  | 'core-strength'
  | 'full-body-cardio';

export type ExerciseCategory = 'legs' | 'shoulders' | 'arms' | 'core' | 'cardio';

export type TrackingReliability = 'high' | 'moderate' | 'camera-dependent';

export type ExerciseId =
  // Legs
  | 'squats'
  | 'reverse-lunges'
  | 'side-lunges'
  | 'calf-raises'
  | 'standing-knee-raises'
  | 'standing-leg-curls'
  // Shoulders
  | 'lateral-raises'
  | 'front-raises'
  | 'shoulder-press'
  | 'shoulder-rolls'
  | 'arm-circles'
  | 'reverse-fly'
  // Arms
  | 'bicep-curls'
  | 'alt-bicep-curls'
  | 'tricep-extensions'
  | 'standing-arm-raises'
  | 'wall-pushups'
  // Core
  | 'knee-to-elbow-crunches'
  | 'cross-body-crunches'
  | 'torso-twists'
  | 'side-bends'
  | 'cross-body-knee-raises'
  // Cardio
  | 'marching-in-place'
  | 'step-jacks'
  | 'alt-side-steps'
  | 'alt-forward-punches';

export type AppScreen =
  | 'dashboard'
  | 'routines'
  | 'routine-preview'
  | 'calibration'
  | 'session'
  | 'results'
  | 'statistics'
  | 'achievements'
  | 'settings';

export type KeypointName =
  | 'nose'
  | 'left_eye'
  | 'right_eye'
  | 'left_ear'
  | 'right_ear'
  | 'left_shoulder'
  | 'right_shoulder'
  | 'left_elbow'
  | 'right_elbow'
  | 'left_wrist'
  | 'right_wrist'
  | 'left_hip'
  | 'right_hip'
  | 'left_knee'
  | 'right_knee'
  | 'left_ankle'
  | 'right_ankle';

export interface NormalizedKeypoint {
  name: KeypointName;
  x: number; // 0..1 relative to rendered canvas (mirrored if enabled)
  y: number; // 0..1 relative to rendered canvas
  score: number;
}

export interface JointAngles {
  leftElbow: number | null;
  rightElbow: number | null;
  leftShoulder: number | null;
  rightShoulder: number | null;
  leftHip: number | null;
  rightHip: number | null;
  leftKnee: number | null;
  rightKnee: number | null;
  torsoLeanDeg: number | null;
}

export interface TrackedPose {
  keypoints: NormalizedKeypoint[];
  map: Partial<Record<KeypointName, NormalizedKeypoint>>;
  angles: JointAngles;
  avgConfidence: number;
  visibleCount: number;
  bodyCenter: { x: number; y: number } | null;
  shoulderWidth: number;
  torsoHeight: number;
  torsoVisible: boolean;
  fullBodyVisible: boolean;
  lightingQuality: 'good' | 'dim' | 'bright';
  detected: boolean;
  timestamp: number;
}

export interface PoseFeatureFrame {
  timestamp: number;
  // Normalized relative metrics (scale-invariant)
  avgKneeAngle: number | null;
  minKneeAngle: number | null;
  avgHipAngle: number | null;
  avgElbowAngle: number | null;
  leftElbowAngle: number | null;
  rightElbowAngle: number | null;
  leftShoulderAngle: number | null;
  rightShoulderAngle: number | null;
  avgShoulderAngle: number | null;
  hipY: number | null;
  shoulderY: number | null;
  shoulderWidth: number;
  torsoHeight: number;
  torsoLeanDeg: number | null;
  // Wrist heights relative to shoulders (negative = above shoulder, positive = below)
  leftWristRelY: number | null;
  rightWristRelY: number | null;
  // Wrist horizontal distance from body center normalized by shoulder width
  leftWristRelX: number | null;
  rightWristRelX: number | null;
  // Wrist vertical distance relative to hip (0 = hip, -1 = shoulder)
  leftWristSpread: number | null;
  rightWristSpread: number | null;
  // Ankle & knee elevations normalized by torsoHeight
  leftKneeLift: number | null;
  rightKneeLift: number | null;
  leftAnkleY: number | null;
  rightAnkleY: number | null;
  hipCenterX: number | null;
  ankleSpread: number | null;
  // Shoulder / elbow / wrist cross-body proximity normalized by torsoHeight
  leftCrossDist: number | null;
  rightCrossDist: number | null;
  leftSameSideDist: number | null;
  rightSameSideDist: number | null;
  // Shoulder twist proxy (relative horizontal compression)
  shoulderWidthRatio: number | null;
  // Side bend angle proxy
  shoulderTiltDeg: number | null;
  // Required region visibility flags
  armsVisible: boolean;
  legsVisible: boolean;
  anklesVisible: boolean;
  torsoVisible: boolean;
  // Velocity proxies (change per second)
  hipVy: number;
  leftWristVy: number;
  rightWristVy: number;
  leftWristVx: number;
  rightWristVx: number;
  hipVx: number;
  rawPose: TrackedPose;
}

export type RepPhase =
  | 'READY'
  | 'START_POSITION'
  | 'MOVEMENT_PHASE'
  | 'END_POSITION'
  | 'RETURN_TO_START';

export interface ExerciseDefinition {
  id: ExerciseId;
  name: string;
  shortName: string;
  category: ExerciseCategory;
  targetMuscle: string;
  instructions: string;
  cameraTip: string;
  repRule: string;
  reliability: TrackingReliability;
  requiredRegions: Array<'arms' | 'legs' | 'ankles' | 'torso'>;
  defaultReps: number;
  autoCountable: boolean;
}

export interface RoutineExerciseConfig {
  exerciseId: ExerciseId;
  targetReps: number;
  restSeconds: number;
}

export interface RoutineDefinition {
  id: RoutineId;
  name: string;
  subtitle: string;
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'All Levels';
  estimatedMinutes: number;
  image: string;
  exercises: RoutineExerciseConfig[];
}

export interface RecognitionSnapshot {
  activeExerciseId: ExerciseId | null;
  candidateExerciseId: ExerciseId | null;
  statusText: string; // e.g., "Waiting for movement", "Identifying exercise...", "Squats detected"
  confidence: number; // 0..100
  activePhase: RepPhase;
  feedbackText: string;
  repCounts: Partial<Record<ExerciseId, number>>;
  totalReps: number;
  lastRepEvent: {
    exerciseId: ExerciseId;
    count: number;
    timestamp: number;
  } | null;
  autoSwitchEvent: {
    exerciseId: ExerciseId;
    timestamp: number;
  } | null;
  exerciseVisibility: Partial<Record<ExerciseId, boolean>>;
  confidenceSamples: number[];
}

export interface WorkoutSessionRecord {
  id: string;
  mode: AppMode;
  routineId?: RoutineId;
  routineName?: string;
  totalReps: number;
  exercisesPerformed: Array<{
    exerciseId: ExerciseId;
    name: string;
    reps: number;
  }>;
  durationSec: number;
  avgConfidence: number; // 0..100
  routineCompleted?: boolean;
  timestamp: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  metricLabel: string;
  check: (stats: SessionStatsState) => boolean;
}

export interface AchievementState extends AchievementDef {
  unlockedAt: number | null;
}

export interface SessionStatsState {
  totalSessions: number;
  totalReps: number;
  bestChallengeReps: number;
  bestSessionReps: number;
  completedRoutines: number;
  totalDurationSec: number;
  averageConfidence: number;
  personalBestByExercise: Partial<Record<ExerciseId, number>>;
  sessions: WorkoutSessionRecord[];
  unlockedAchievements: Record<string, number>;
}

export interface AppSettings {
  mirrored: boolean;
  soundEnabled: boolean;
  confidenceThreshold: number;
  showSkeleton: boolean;
  reducedMotion: boolean;
  defaultRestSec: number;
}

export interface RoutineProgressState {
  routineId: RoutineId;
  currentIndex: number;
  completedIndices: number[];
  skippedIndices: number[];
  currentExerciseReps: number;
  targetReps: number;
  restRemainingSec: number;
  inRest: boolean;
  routineFinished: boolean;
  overrides: RoutineExerciseConfig[];
}
