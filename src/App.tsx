import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  FastForward,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AppMode,
  AppScreen,
  ExerciseId,
  RoutineExerciseConfig,
  RoutineId,
  WorkoutSessionRecord,
} from './types';
import { EXERCISE_MAP } from './data/exercises';
import { ROUTINE_MAP } from './data/routines';
import { GameSessionEngine } from './engines/GameSessionEngine';
import { useWebcam } from './hooks/useWebcam';
import { usePoseDetection } from './hooks/usePoseDetection';
import { useExerciseRecognition } from './hooks/useExerciseRecognition';
import { useWorkoutSession } from './hooks/useWorkoutSession';
import { useSessionStats } from './hooks/useSessionStats';
import { soundEngine } from './utils/audioUtils';
import { ParticleEffects } from './components/ParticleEffects';
import { Dashboard } from './components/Dashboard';
import { RoutineSelector } from './components/RoutineSelector';
import { CalibrationScreen } from './components/CalibrationScreen';
import { CameraArena } from './components/CameraArena';
import { ExerciseList, SELECTABLE_EXERCISES } from './components/ExerciseList';
import { GameHUD } from './components/GameHUD';
import { CountdownTimer } from './components/CountdownTimer';
import { ResultsScreen } from './components/ResultsScreen';
import { StatisticsDashboard } from './components/StatisticsDashboard';
import { AchievementsView } from './components/AchievementsView';
import { SettingsView } from './components/SettingsView';

export default function App() {
  const [booting, setBooting] = useState(true);
  const [screen, setScreen] = useState<AppScreen>('dashboard');
  const [mode, setMode] = useState<AppMode>('free');
  const [selectedRoutineId, setSelectedRoutineId] = useState<RoutineId | null>(null);
  const [selectedExerciseId, setSelectedExerciseId] = useState<ExerciseId>('squats');
  const [routineOverrides, setRoutineOverrides] = useState<RoutineExerciseConfig[] | null>(
    null
  );
  const [lastRecord, setLastRecord] = useState<WorkoutSessionRecord | null>(null);
  const [newlyUnlocked, setNewlyUnlocked] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{
    text: string;
    tone: 'teal' | 'amber' | 'rose' | 'white';
    id: number;
  }>({ text: '', tone: 'teal', id: 0 });
  const [autoPausedForTracking, setAutoPausedForTracking] = useState(false);

  const canvasSizeRef = useRef({ width: 960, height: 540 });
  const feedbackSeqRef = useRef(0);
  const lostTrackingTimerRef = useRef<number | null>(null);
  const finishingRef = useRef(false);

  const {
    stats,
    settings,
    achievements,
    weeklyActivity,
    recordSession,
    updateSettings,
    resetStats,
  } = useSessionStats();

  const {
    videoRef,
    bindVideoElement,
    status: cameraStatus,
    errorMessage: cameraError,
    startCamera,
    stopCamera,
  } = useWebcam();

  const poseEnabled =
    cameraStatus === 'active' &&
    (screen === 'calibration' || screen === 'session');

  const {
    modelStatus,
    modelError,
    backendName,
    initModel,
    poseRef,
    telemetry,
  } = usePoseDetection({
    videoRef,
    canvasSizeRef,
    enabled: poseEnabled,
    mirrored: settings.mirrored,
    confidenceThreshold: settings.confidenceThreshold,
  });

  useEffect(() => {
    const t = window.setTimeout(() => setBooting(false), 750);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    soundEngine.setEnabled(settings.soundEnabled);
  }, [settings.soundEnabled]);

  const showToast = useCallback(
    (text: string, tone: 'teal' | 'amber' | 'rose' | 'white' = 'teal') => {
      feedbackSeqRef.current += 1;
      setFeedback({ text, tone, id: feedbackSeqRef.current });
    },
    []
  );

  // Use refs for cross-hook callbacks to prevent circular dependency issues
  const snapshotRefHolder = useRef<(() => ReturnType<typeof useExerciseRecognition>['snapshot']) | null>(null);
  const registerRoutineRepRef = useRef<((count: number) => void) | null>(null);

  const finalizeSession = useCallback(
    (durationSec: number, routineCompleted = false) => {
      if (finishingRef.current) return;
      finishingRef.current = true;
      const snap = snapshotRefHolder.current?.();
      if (snap) {
        const record = GameSessionEngine.buildSessionRecord({
          mode,
          snapshot: snap,
          durationSec,
          routineId: mode === 'routine' ? selectedRoutineId ?? undefined : undefined,
          routineCompleted,
        });
        const unlocked = recordSession(record);
        setLastRecord(record);
        setNewlyUnlocked(unlocked);
      }
      stopCamera();
      setAutoPausedForTracking(false);
      setScreen('results');
      window.setTimeout(() => {
        finishingRef.current = false;
      }, 300);
    },
    [mode, selectedRoutineId, recordSession, stopCamera]
  );

  const {
    countdownValue,
    sessionStarted,
    paused,
    setPaused,
    elapsedSec,
    challengeRemainingSec,
    routineState,
    initSession,
    startActiveSession,
    resetActiveSession,
    registerRoutineRep,
    skipRoutineExercise,
    repeatRoutineExercise,
    skipRest,
  } = useWorkoutSession({
    active: screen === 'session',
    mode,
    routineId: selectedRoutineId,
    routineOverrides,
    onChallengeComplete: (sec) => finalizeSession(sec, false),
    onRoutineComplete: (sec) => finalizeSession(sec, true),
  });

  registerRoutineRepRef.current = registerRoutineRep;

  const activeRoutineExerciseId: ExerciseId | null = useMemo(() => {
    if (mode !== 'routine' || !routineState || routineState.inRest) return null;
    return routineState.overrides[routineState.currentIndex]?.exerciseId ?? null;
  }, [mode, routineState]);

  const recognitionActive = screen === 'session' && cameraStatus === 'active';
  const lockedExerciseId: ExerciseId | null =
    mode === 'routine' ? activeRoutineExerciseId : selectedExerciseId;
  const countingEnabled =
    screen === 'session' &&
    sessionStarted &&
    countdownValue === null &&
    !paused &&
    !autoPausedForTracking &&
    !(mode === 'routine' && routineState?.inRest);

  const { snapshot, snapshotRef, resetAll, resetExercise, switchExercise } =
    useExerciseRecognition({
      poseRef,
      active: recognitionActive,
      confidenceThreshold: settings.confidenceThreshold,
      lockedExerciseId,
      countingEnabled,
      onRepCompleted: (exerciseId, count) => {
        soundEngine.playHit(Math.min(10, count));
        showToast('REP +1', 'teal');
        if (mode === 'routine' && exerciseId === activeRoutineExerciseId) {
          registerRoutineRepRef.current?.(count);
        }
      },
      onExerciseSwitched: (exerciseId) => {
        const name = EXERCISE_MAP[exerciseId]?.shortName ?? exerciseId;
        showToast(`${name.toUpperCase()}`, 'white');
      },
    });

  snapshotRefHolder.current = () => snapshotRef.current;

  // Auto-pause counting gently if tracking drops out for >2.4s while session is running
  useEffect(() => {
    if (
      screen !== 'session' ||
      !sessionStarted ||
      countdownValue !== null ||
      paused
    ) {
      if (lostTrackingTimerRef.current) {
        window.clearTimeout(lostTrackingTimerRef.current);
        lostTrackingTimerRef.current = null;
      }
      return;
    }

    if (!telemetry.detected) {
      if (!autoPausedForTracking && !lostTrackingTimerRef.current) {
        lostTrackingTimerRef.current = window.setTimeout(() => {
          setAutoPausedForTracking(true);
          lostTrackingTimerRef.current = null;
        }, 2400);
      }
    } else {
      if (lostTrackingTimerRef.current) {
        window.clearTimeout(lostTrackingTimerRef.current);
        lostTrackingTimerRef.current = null;
      }
      if (autoPausedForTracking) {
        setAutoPausedForTracking(false);
      }
    }
  }, [
    screen,
    sessionStarted,
    countdownValue,
    paused,
    telemetry.detected,
    autoPausedForTracking,
  ]);

  // Keyboard shortcuts for Pause / Resume
  useEffect(() => {
    if (screen !== 'session') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, setPaused]);

  const navigate = useCallback(
    (next: AppScreen) => {
      if (next !== 'calibration' && next !== 'session') {
        stopCamera();
      }
      setAutoPausedForTracking(false);
      setPaused(false);
      setScreen(next);
    },
    [stopCamera, setPaused]
  );

  const handleSelectMode = useCallback((nextMode: AppMode) => {
    soundEngine.unlock();
    setMode(nextMode);
    if (nextMode === 'routine') {
      setSelectedRoutineId(null);
      setRoutineOverrides(null);
      setScreen('routines');
    } else {
      setScreen('calibration');
    }
  }, []);

  const handleViewRoutine = useCallback((id: RoutineId) => {
    const def = ROUTINE_MAP[id];
    setMode('routine');
    setSelectedRoutineId(id);
    setRoutineOverrides(def.exercises.map((e) => ({ ...e })));
    setScreen('routine-preview');
  }, []);

  const handleStartRoutineDirect = useCallback((id: RoutineId) => {
    soundEngine.unlock();
    const def = ROUTINE_MAP[id];
    setMode('routine');
    setSelectedRoutineId(id);
    setRoutineOverrides(def.exercises.map((e) => ({ ...e })));
    setScreen('calibration');
  }, []);

  const handleEnableCamera = useCallback(async () => {
    soundEngine.unlock();
    const ok = await startCamera();
    if (ok) {
      await initModel();
    }
  }, [startCamera, initModel]);

  const handleStartSession = useCallback(() => {
    soundEngine.unlock();
    finishingRef.current = false;
    resetAll();
    setAutoPausedForTracking(false);
    setFeedback({ text: '', tone: 'teal', id: 0 });
    initSession(mode, selectedRoutineId, routineOverrides);
    setScreen('session');
  }, [mode, selectedRoutineId, routineOverrides, resetAll, initSession]);

  const handleSelectDirectExercise = useCallback(
    (exerciseId: ExerciseId) => {
      setSelectedExerciseId(exerciseId);
      switchExercise(exerciseId);
      const label =
        SELECTABLE_EXERCISES.find((e) => e.id === exerciseId)?.label ??
        EXERCISE_MAP[exerciseId]?.shortName ??
        exerciseId;
      showToast(label, 'teal');
    },
    [switchExercise, showToast]
  );

  const handleResetDirectSession = useCallback(() => {
    resetAll();
    resetActiveSession();
    setAutoPausedForTracking(false);
    setFeedback({ text: '', tone: 'teal', id: 0 });
    switchExercise(selectedExerciseId);
  }, [resetAll, resetActiveSession, switchExercise, selectedExerciseId]);

  const unlockedCount = useMemo(
    () => achievements.filter((a) => a.unlockedAt !== null).length,
    [achievements]
  );

  const selectedRoutineDef = selectedRoutineId
    ? ROUTINE_MAP[selectedRoutineId]
    : null;

  if (booting) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#060A12] px-6 text-center">
        <div className="relative flex h-24 w-24 items-center justify-center">
          <div className="animate-spin-slow absolute inset-0 rounded-full border-2 border-[#00FFD5]/25 border-t-[#00FFD5]" />
          <div className="animate-spin-reverse absolute inset-3 rounded-full border border-[#00FFD5]/20 border-b-[#00FFD5]" />
          <Activity className="h-8 w-8 text-[#00FFD5]" />
        </div>
        <div className="mt-6 font-display text-3xl font-bold tracking-wide text-[#ECF6FA]">
          MotionX AI
        </div>
        <p className="mt-1 text-xs text-[#98ACC0]">Preparing Exercise Arena</p>
      </div>
    );
  }

  return (
    <div
      className={`dashboard-grid-bg relative min-h-screen ${
        settings.reducedMotion ? 'reduced-motion' : ''
      }`}
    >
      <ParticleEffects reducedMotion={settings.reducedMotion} density={30} />

      {/* Clean 3-Zone Top Bar */}
      {screen !== 'session' && (
        <header className="sticky top-0 z-40 border-b border-white/10 bg-[#060A12]/80 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="whitespace-nowrap shrink-0 font-display text-2xl font-bold tracking-wide text-[#ECF6FA] transition-colors hover:text-[#00FFD5]"
            >
              MotionX AI
            </button>

            <nav className="hidden items-center gap-6 text-sm font-medium text-[#98ACC0] md:flex">
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#ECF6FA] ${
                  screen === 'dashboard' ? 'text-[#00FFD5]' : ''
                }`}
              >
                Modes
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('routine');
                  setSelectedRoutineId(null);
                  navigate('routines');
                }}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#ECF6FA] ${
                  screen === 'routines' || screen === 'routine-preview'
                    ? 'text-[#00FFD5]'
                    : ''
                }`}
              >
                Routines
              </button>
              <button
                type="button"
                onClick={() => navigate('statistics')}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#ECF6FA] ${
                  screen === 'statistics' ? 'text-[#00FFD5]' : ''
                }`}
              >
                Statistics
              </button>
              <button
                type="button"
                onClick={() => navigate('achievements')}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#ECF6FA] ${
                  screen === 'achievements' ? 'text-[#00FFD5]' : ''
                }`}
              >
                Achievements
              </button>
              <button
                type="button"
                onClick={() => navigate('settings')}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#ECF6FA] ${
                  screen === 'settings' ? 'text-[#00FFD5]' : ''
                }`}
              >
                Settings
              </button>
            </nav>

            <div className="flex shrink-0 items-center gap-3">
              <button
                type="button"
                onClick={() => handleSelectMode('free')}
                className="teal-button whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-xs font-semibold"
              >
                Start Free Mode
              </button>
            </div>
          </div>
        </header>
      )}

      <main className="relative z-10">
        {screen === 'dashboard' && (
          <Dashboard
            stats={stats}
            cameraStatus={cameraStatus}
            unlockedCount={unlockedCount}
            totalAchievements={achievements.length}
            onSelectMode={handleSelectMode}
            onNavigate={(dest) => navigate(dest)}
          />
        )}

        {(screen === 'routines' || screen === 'routine-preview') && (
          <RoutineSelector
            selectedRoutine={screen === 'routine-preview' ? selectedRoutineDef : null}
            previewOverrides={routineOverrides}
            onViewRoutine={handleViewRoutine}
            onStartRoutineDirect={handleStartRoutineDirect}
            onUpdateOverrides={setRoutineOverrides}
            onStartPreviewedRoutine={() => setScreen('calibration')}
            onBackToRoutines={() => {
              setSelectedRoutineId(null);
              setScreen('routines');
            }}
            onBackToDashboard={() => navigate('dashboard')}
          />
        )}

        {screen === 'calibration' && (
          <CalibrationScreen
            mode={mode}
            subtitle={
              mode === 'routine' && selectedRoutineDef
                ? selectedRoutineDef.name
                : mode === 'challenge30'
                  ? '30-second countdown · select any exercise'
                  : 'One-click exercise tracking'
            }
            settings={settings}
            cameraStatus={cameraStatus}
            cameraError={cameraError}
            modelStatus={modelStatus}
            modelError={modelError}
            backendName={backendName}
            bindVideoElement={bindVideoElement}
            poseRef={poseRef}
            telemetry={telemetry}
            onEnableCamera={handleEnableCamera}
            onStartSession={handleStartSession}
            onBack={() =>
              navigate(mode === 'routine' ? 'routines' : 'dashboard')
            }
          />
        )}

        {screen === 'session' && mode === 'routine' && (
          <div className="mx-auto max-w-[1440px] px-4 py-4 sm:px-6">
            <div className="flex flex-col gap-4">
              <GameHUD
                mode={mode}
                snapshot={snapshot}
                elapsedSec={elapsedSec}
                challengeRemainingSec={challengeRemainingSec}
                routineState={routineState}
                fps={telemetry.fps}
                cameraActive={cameraStatus === 'active'}
                trackingActive={telemetry.detected}
                paused={paused || autoPausedForTracking}
                soundEnabled={settings.soundEnabled}
                onTogglePause={() => {
                  setAutoPausedForTracking(false);
                  setPaused((p) => !p);
                }}
                onToggleSound={() =>
                  updateSettings({ soundEnabled: !settings.soundEnabled })
                }
                onEndSession={() => finalizeSession(elapsedSec, false)}
                onExit={() => navigate('dashboard')}
              />

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                {/* Main Live Webcam Arena */}
                <div className="lg:col-span-8 xl:col-span-9">
                  <div className="relative">
                    <CameraArena
                      bindVideoElement={bindVideoElement}
                      poseRef={poseRef}
                      canvasSizeRef={canvasSizeRef}
                      mirrored={settings.mirrored}
                      confidenceThreshold={settings.confidenceThreshold}
                      showSkeleton={settings.showSkeleton}
                      reducedMotion={settings.reducedMotion}
                      trackingActive={telemetry.detected}
                      cameraActive={cameraStatus === 'active'}
                      countdownValue={countdownValue}
                      paused={paused || autoPausedForTracking}
                      autoPausedForTracking={autoPausedForTracking}
                      feedbackText={feedback.text}
                      feedbackTone={feedback.tone}
                      feedbackId={feedback.id}
                      onResume={() => setPaused(false)}
                    />

                    {/* Routine Rest Interval Overlay */}
                    {routineState?.inRest && (
                      <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 rounded-2xl bg-[#050913]/82 p-6 text-center backdrop-blur-sm">
                        <div className="text-xs font-medium text-[#00FFD5]">
                          Exercise completed · Recover before next set
                        </div>
                        <CountdownTimer
                          remainingSec={routineState.restRemainingSec}
                          totalSec={
                            routineState.overrides[routineState.currentIndex]
                              ?.restSeconds || 15
                          }
                          label="rest"
                          size={112}
                        />
                        <div>
                          <div className="text-xs text-[#98ACC0]">Up next</div>
                          <div className="font-display text-3xl font-bold text-[#ECF6FA]">
                            {
                              EXERCISE_MAP[
                                routineState.overrides[routineState.currentIndex + 1]
                                  ?.exerciseId
                              ]?.name
                            }
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={skipRest}
                          className="teal-button rounded-xl px-5 py-2.5 text-sm"
                        >
                          Skip Rest & Start Next
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Live feedback strip under camera */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0A1221]/80 px-4 py-2.5 text-xs text-[#98ACC0]">
                    <span className="font-medium text-[#ECF6FA]">
                      {snapshot.feedbackText}
                    </span>
                    <span>
                      Press P or Escape to pause · Controlled full range of motion
                    </span>
                  </div>
                </div>

                {/* Guided Sequence Sidebar */}
                <div className="lg:col-span-4 xl:col-span-3">
                  {routineState && (
                    <aside className="glass-panel flex h-full flex-col rounded-2xl p-4">
                      <div className="border-b border-white/10 pb-3">
                        <div className="text-xs text-[#00FFD5]">
                          Exercise {routineState.currentIndex + 1} of{' '}
                          {routineState.overrides.length}
                        </div>
                        <h2 className="mt-0.5 font-display text-2xl font-bold text-[#ECF6FA]">
                          {selectedRoutineDef?.name}
                        </h2>
                      </div>

                      {activeRoutineExerciseId && (
                        <div className="mt-4 rounded-xl border border-[#00FFD5]/30 bg-[#00FFD5]/8 p-3.5">
                          <div className="font-display text-xl font-bold text-[#ECF6FA]">
                            {EXERCISE_MAP[activeRoutineExerciseId].name}
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#C2D4E3]">
                            {EXERCISE_MAP[activeRoutineExerciseId].instructions}
                          </p>
                          <div className="mt-3 flex items-center justify-between text-xs">
                            <span className="text-[#98ACC0]">Remaining</span>
                            <span className="font-telemetry font-semibold text-[#00FFD5]">
                              {Math.max(
                                0,
                                routineState.targetReps - routineState.currentExerciseReps
                              )}{' '}
                              reps
                            </span>
                          </div>
                        </div>
                      )}

                      <div className="mt-4 flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (activeRoutineExerciseId) {
                              resetExercise(activeRoutineExerciseId);
                            }
                            repeatRoutineExercise();
                          }}
                          className="secondary-button inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Repeat</span>
                        </button>
                        <button
                          type="button"
                          onClick={skipRoutineExercise}
                          className="secondary-button inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs"
                        >
                          <FastForward className="h-3.5 w-3.5" />
                          <span>Skip</span>
                        </button>
                      </div>

                      <div className="mt-4 flex-1 overflow-y-auto">
                        <div className="mb-2 text-[11px] font-medium text-[#98ACC0]">
                          Sequence
                        </div>
                        <div className="flex flex-col gap-1.5">
                          {routineState.overrides.map((item, idx) => {
                            const ex = EXERCISE_MAP[item.exerciseId];
                            const isCurrent = idx === routineState.currentIndex;
                            const isDone = routineState.completedIndices.includes(idx);
                            const isSkipped = routineState.skippedIndices.includes(idx);
                            return (
                              <div
                                key={`${item.exerciseId}-${idx}`}
                                className={`flex items-center justify-between rounded-lg border px-2.5 py-2 text-xs ${
                                  isCurrent
                                    ? 'exercise-row-active text-[#ECF6FA]'
                                    : isDone
                                      ? 'border-white/10 bg-white/[0.04] text-[#00FFD5]'
                                      : 'border-transparent text-[#98ACC0]'
                                }`}
                              >
                                <span className="truncate font-medium">
                                  {idx + 1}. {ex.shortName}
                                </span>
                                <span className="font-telemetry ml-2 shrink-0 text-[11px]">
                                  {isDone ? (
                                    <CheckCircle2 className="inline h-3.5 w-3.5" />
                                  ) : isSkipped ? (
                                    'Skipped'
                                  ) : isCurrent ? (
                                    `${routineState.currentExerciseReps}/${item.targetReps}`
                                  ) : (
                                    `${item.targetReps}`
                                  )}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </aside>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {screen === 'session' && mode !== 'routine' && (() => {
          const selectedOption =
            SELECTABLE_EXERCISES.find((e) => e.id === selectedExerciseId) ??
            SELECTABLE_EXERCISES[0];
          const selectedDef = EXERCISE_MAP[selectedExerciseId];
          const selectedReps = snapshot.repCounts[selectedExerciseId] ?? 0;
          const trackingUnavailable =
            cameraStatus !== 'active' ||
            !telemetry.detected ||
            snapshot.exerciseVisibility[selectedExerciseId] === false;

          const formatClock = (sec: number) => {
            const m = Math.floor(sec / 60);
            const s = sec % 60;
            return `${m}:${s.toString().padStart(2, '0')}`;
          };

          return (
            <div className="mx-auto max-w-[1520px] px-4 py-4 sm:px-6">
              <div className="flex flex-col gap-4">
                {/* 3-Column Layout: LEFT flat buttons | CENTER webcam | RIGHT live stats */}
                <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
                  {/* LEFT: Single flat scrollable list of 21 clickable exercise buttons */}
                  <div className="order-2 lg:order-1 lg:col-span-3 xl:col-span-2">
                    <ExerciseList
                      snapshot={snapshot}
                      selectedExerciseId={selectedExerciseId}
                      onSelectExercise={handleSelectDirectExercise}
                    />
                  </div>

                  {/* CENTER: Selected exercise banner above webcam + live MoveNet viewport */}
                  <div className="order-1 lg:order-2 lg:col-span-6 xl:col-span-7">
                    <div className="hud-surface mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-2.5">
                      <div>
                        <div className="text-[11px] font-medium text-[#98ACC0]">
                          {mode === 'challenge30'
                            ? '30-Second Challenge · Selected exercise'
                            : 'Free Mode · Selected exercise'}
                        </div>
                        <h1 className="font-display text-2xl font-bold leading-tight text-[#00FFD5] sm:text-3xl">
                          {selectedOption.label}
                        </h1>
                      </div>

                      <div className="flex items-center gap-3 text-xs text-[#98ACC0]">
                        <span className="font-telemetry">{telemetry.fps} FPS</span>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateSettings({ soundEnabled: !settings.soundEnabled })
                          }
                          aria-label={
                            settings.soundEnabled ? 'Mute sound' : 'Enable sound'
                          }
                          className="secondary-button inline-flex h-8 w-8 items-center justify-center rounded-lg"
                        >
                          {settings.soundEnabled ? (
                            <Volume2 className="h-3.5 w-3.5" />
                          ) : (
                            <VolumeX className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('dashboard')}
                          aria-label="Exit to dashboard"
                          className="secondary-button inline-flex h-8 w-8 items-center justify-center rounded-lg"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <CameraArena
                      bindVideoElement={bindVideoElement}
                      poseRef={poseRef}
                      canvasSizeRef={canvasSizeRef}
                      mirrored={settings.mirrored}
                      confidenceThreshold={settings.confidenceThreshold}
                      showSkeleton={settings.showSkeleton}
                      reducedMotion={settings.reducedMotion}
                      trackingActive={telemetry.detected}
                      cameraActive={cameraStatus === 'active'}
                      countdownValue={countdownValue}
                      paused={sessionStarted && (paused || autoPausedForTracking)}
                      autoPausedForTracking={autoPausedForTracking}
                      feedbackText={feedback.text}
                      feedbackTone={feedback.tone}
                      feedbackId={feedback.id}
                      onResume={() => setPaused(false)}
                    />
                  </div>

                  {/* RIGHT: Selected exercise, large rep counter, detection status, timer, total reps */}
                  <aside className="order-3 flex flex-col gap-3.5 lg:col-span-3">
                    <div className="glass-panel-strong neon-edge rounded-2xl p-5">
                      <div className="text-xs text-[#98ACC0]">Selected exercise</div>
                      <div className="mt-0.5 font-display text-3xl font-bold leading-tight text-[#ECF6FA]">
                        {selectedOption.label}
                      </div>

                      <div className="mt-4 border-y border-white/10 py-4 text-center">
                        <div className="text-xs text-[#98ACC0]">Live repetitions</div>
                        <div className="font-telemetry mt-1 text-6xl font-bold leading-none text-[#00FFD5]">
                          {selectedReps}
                        </div>
                        <div className="mt-1.5 text-xs text-[#98ACC0]">
                          {selectedDef.repRule}
                        </div>
                      </div>

                      {/* Movement detection status */}
                      <div className="mt-4 flex flex-col gap-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-[#98ACC0]">Detection status</span>
                          <span
                            className={`font-medium ${
                              trackingUnavailable
                                ? 'text-[#FFB020]'
                                : !sessionStarted
                                  ? 'text-[#ECF6FA]'
                                  : paused
                                    ? 'text-[#FFB020]'
                                    : 'text-[#00FFD5]'
                            }`}
                          >
                            {cameraStatus !== 'active'
                              ? 'Camera off'
                              : !telemetry.detected
                                ? 'Tracking unavailable'
                                : snapshot.exerciseVisibility[selectedExerciseId] ===
                                    false
                                  ? 'Body not in view'
                                  : !sessionStarted
                                    ? 'Ready — click Start'
                                    : paused
                                      ? 'Paused'
                                      : 'Active tracking'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-[#98ACC0]">Movement phase</span>
                          <span className="font-telemetry text-[#ECF6FA]">
                            {snapshot.activePhase.replace(/_/g, ' ')}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-[#98ACC0]">Confidence</span>
                          <span className="font-telemetry text-[#ECF6FA]">
                            {telemetry.confidence}%
                          </span>
                        </div>
                      </div>

                      {trackingUnavailable && (
                        <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#FFB020]/35 bg-[#FFB020]/10 p-2.5 text-[11px] leading-snug text-[#FFE6B5]">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FFB020]" />
                          <span>
                            {cameraStatus !== 'active'
                              ? 'Webcam is inactive. Enable camera to count real reps.'
                              : !telemetry.detected
                                ? 'Tracking unavailable — step back into camera view.'
                                : selectedDef.cameraTip}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Session timer + Total repetitions */}
                    <div className="glass-panel rounded-2xl p-5">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <div className="text-xs text-[#98ACC0]">
                            {mode === 'challenge30' ? 'Time left' : 'Session timer'}
                          </div>
                          {mode === 'challenge30' ? (
                            <div className="mt-2">
                              <CountdownTimer
                                remainingSec={challengeRemainingSec}
                                totalSec={30}
                                label="sec"
                                size={78}
                              />
                            </div>
                          ) : (
                            <div className="font-telemetry mt-1 text-3xl font-bold text-[#ECF6FA]">
                              {formatClock(elapsedSec)}
                            </div>
                          )}
                        </div>

                        <div className="text-right">
                          <div className="text-xs text-[#98ACC0]">Total reps</div>
                          <div className="font-telemetry mt-1 text-4xl font-bold text-[#00FFD5]">
                            {snapshot.totalReps}
                          </div>
                          <div className="mt-1 text-[11px] text-[#98ACC0]">
                            All exercises
                          </div>
                        </div>
                      </div>
                    </div>
                  </aside>
                </div>

                {/* BOTTOM: Dedicated Control Bar */}
                <div className="hud-surface flex flex-wrap items-center justify-center gap-3 rounded-2xl px-4 py-3 sm:px-6">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      startActiveSession();
                    }}
                    disabled={sessionStarted && countdownValue === null && !paused}
                    className="teal-button inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl px-5 text-sm"
                  >
                    <Play className="h-4 w-4" />
                    <span>Start</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaused(true)}
                    disabled={!sessionStarted || paused}
                    className="secondary-button inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl px-5 text-sm font-medium disabled:opacity-40"
                  >
                    <Pause className="h-4 w-4" />
                    <span>Pause</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAutoPausedForTracking(false);
                      setPaused(false);
                    }}
                    disabled={!sessionStarted || (!paused && !autoPausedForTracking)}
                    className="secondary-button inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl px-5 text-sm font-medium disabled:opacity-40"
                  >
                    <Play className="h-4 w-4" />
                    <span>Resume</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetDirectSession}
                    className="secondary-button inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl px-5 text-sm font-medium"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Reset</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => finalizeSession(elapsedSec, false)}
                    className="secondary-button inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl border-[#FF4D6D]/35 px-5 text-sm font-medium text-[#FFD6DE] hover:border-[#FF4D6D] hover:bg-[#FF4D6D]/12 hover:text-white"
                  >
                    <Square className="h-4 w-4" />
                    <span>End Session</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {screen === 'results' && lastRecord && (
          <ResultsScreen
            record={lastRecord}
            personalBest={
              lastRecord.mode === 'challenge30'
                ? stats.bestChallengeReps
                : stats.bestSessionReps
            }
            newlyUnlocked={newlyUnlocked}
            onStartAgain={() => {
              if (mode === 'routine' && selectedRoutineId) {
                setScreen('calibration');
              } else {
                setScreen('calibration');
              }
            }}
            onViewStats={() => navigate('statistics')}
            onExit={() => navigate('dashboard')}
          />
        )}

        {screen === 'statistics' && (
          <StatisticsDashboard
            stats={stats}
            weeklyActivity={weeklyActivity}
            onBack={() => navigate('dashboard')}
          />
        )}

        {screen === 'achievements' && (
          <AchievementsView
            achievements={achievements}
            onBack={() => navigate('dashboard')}
          />
        )}

        {screen === 'settings' && (
          <SettingsView
            settings={settings}
            onUpdateSettings={updateSettings}
            onResetStats={resetStats}
            onBack={() => navigate('dashboard')}
          />
        )}
      </main>
    </div>
  );
}
