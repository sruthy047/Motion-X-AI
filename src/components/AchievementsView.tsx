import { ArrowLeft, Award, Lock } from 'lucide-react';
import type { AchievementState } from '../types';

interface AchievementsViewProps {
  achievements: AchievementState[];
  onBack: () => void;
}

export function AchievementsView({ achievements, onBack }: AchievementsViewProps) {
  const unlocked = achievements.filter((a) => a.unlockedAt !== null).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold text-[#ECF6FA] sm:text-5xl">
            Achievements
          </h1>
          <p className="mt-1 text-sm text-[#98ACC0]">
            {unlocked} of {achievements.length} badges earned through verified repetitions.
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {achievements.map((item) => {
          const isUnlocked = item.unlockedAt !== null;
          return (
            <div
              key={item.id}
              className={`rounded-2xl p-5 ${
                isUnlocked
                  ? 'glass-panel-strong border-[#00FFD5]/35'
                  : 'glass-panel opacity-75'
              }`}
            >
              <div className="flex items-center justify-between">
                {isUnlocked ? (
                  <Award className="h-6 w-6 text-[#00FFD5]" />
                ) : (
                  <Lock className="h-5 w-5 text-[#6C8094]" />
                )}
                <span className="text-xs text-[#98ACC0]">{item.metricLabel}</span>
              </div>
              <h3 className="mt-4 font-display text-2xl font-bold text-[#ECF6FA]">
                {item.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#98ACC0]">
                {item.description}
              </p>
              <div className="mt-4 border-t border-white/10 pt-3 text-xs">
                {isUnlocked ? (
                  <span className="font-medium text-[#00FFD5]">
                    Unlocked{' '}
                    {new Date(item.unlockedAt!).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                ) : (
                  <span className="text-[#6C8094]">Locked</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
