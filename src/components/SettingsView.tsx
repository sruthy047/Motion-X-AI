import { ArrowLeft, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { AppSettings } from '../types';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetStats: () => void;
  onBack: () => void;
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onResetStats,
  onBack,
}: SettingsViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold text-[#ECF6FA] sm:text-5xl">
            Settings & Accessibility
          </h1>
          <p className="mt-1 text-sm text-[#98ACC0]">
            Configure camera mirroring, skeleton display, recognition confidence, and audio cues.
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

      <div className="flex flex-col gap-5">
        <section className="glass-panel rounded-2xl p-6">
          <h2 className="font-display text-2xl font-bold text-[#ECF6FA]">
            Camera & AI Tracking
          </h2>
          <div className="mt-4 divide-y divide-white/10">
            <ToggleRow
              label="Mirror webcam display"
              description="Flip the video horizontally so left/right movements feel natural."
              checked={settings.mirrored}
              onChange={(val) => onUpdateSettings({ mirrored: val })}
            />
            <ToggleRow
              label="Show neon skeleton overlay"
              description="Render the 17 MoveNet keypoints, connecting lines, and wrist trails."
              checked={settings.showSkeleton}
              onChange={(val) => onUpdateSettings({ showSkeleton: val })}
            />
            <div className="py-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-[#ECF6FA]">
                    Keypoint confidence threshold
                  </div>
                  <p className="text-xs text-[#98ACC0]">
                    Ignore low-confidence keypoints when rendering and validating exercises.
                  </p>
                </div>
                <span className="font-telemetry text-sm font-semibold text-[#00FFD5]">
                  {Math.round(settings.confidenceThreshold * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.18}
                max={0.62}
                step={0.04}
                value={settings.confidenceThreshold}
                onChange={(e) =>
                  onUpdateSettings({
                    confidenceThreshold: parseFloat(e.target.value),
                  })
                }
                className="mt-3 w-full accent-[#00FFD5]"
              />
            </div>
          </div>
        </section>

        <section className="glass-panel rounded-2xl p-6">
          <h2 className="font-display text-2xl font-bold text-[#ECF6FA]">
            Audio & Comfort
          </h2>
          <div className="mt-4 divide-y divide-white/10">
            <ToggleRow
              label="Sound effects"
              description="Play gentle synthesized tones for completed reps, countdowns, and switches."
              checked={settings.soundEnabled}
              onChange={(val) => onUpdateSettings({ soundEnabled: val })}
            />
            <ToggleRow
              label="Reduced motion"
              description="Turn off ambient particles, scanning sweep, and transient animations."
              checked={settings.reducedMotion}
              onChange={(val) => onUpdateSettings({ reducedMotion: val })}
            />
          </div>
        </section>

        <section className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#ECF6FA]">
              Local Statistics
            </h2>
            <p className="text-xs text-[#98ACC0]">
              Clear all locally stored workout history, personal bests, and unlocked achievements.
            </p>
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="secondary-button inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm text-[#FF8CA0]"
            >
              <Trash2 className="h-4 w-4" />
              <span>Reset History</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetStats();
                  setConfirmReset(false);
                }}
                className="rounded-lg bg-[#FF4D6D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff6682]"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="secondary-button rounded-lg px-4 py-2 text-xs"
              >
                Cancel
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div>
        <div className="text-sm font-medium text-[#ECF6FA]">{label}</div>
        <p className="text-xs text-[#98ACC0]">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-[#00FFD5]' : 'bg-white/15'
        }`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-[#060A12] transition-transform ${
            checked ? 'left-6' : 'left-1'
          }`}
        />
      </button>
    </div>
  );
}
