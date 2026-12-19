import { ArrowRight, Infinity as InfinityIcon, ListChecks, Timer } from 'lucide-react';
import { useState } from 'react';
import type { AppMode } from '../types';

interface ModeCardData {
  id: AppMode;
  title: string;
  tagline: string;
  description: string;
  meta: string;
  ctaLabel: string;
  image: string;
  icon: typeof InfinityIcon;
}

const MODE_CARDS: ModeCardData[] = [
  {
    id: 'free',
    title: 'Free Mode',
    tagline: 'Select any exercise and track every repetition live.',
    description:
      'Pick any exercise in one click for unlimited workout time. Switch exercises anytime while keeping every previous repetition count.',
    meta: 'Open duration · One-click select',
    ctaLabel: 'Start Free Mode',
    image: '/src/assets/images/mode_free_workout_1797702118494.jpg',
    icon: InfinityIcon,
  },
  {
    id: 'challenge30',
    title: '30-Second Challenge',
    tagline: 'Complete as many controlled repetitions as possible within 30 seconds.',
    description:
      'Choose your exercise before starting the 30-second countdown, switch anytime without resetting the timer, and save your personal best.',
    meta: '30s timer · Controlled tempo',
    ctaLabel: 'Start Challenge',
    image: '/src/assets/images/mode_challenge_30_1797702118916.jpg',
    icon: Timer,
  },
  {
    id: 'routine',
    title: 'Workout Routine',
    tagline: 'Follow an AI-guided workout plan.',
    description:
      'Choose from five structured bodyweight plans—Legs, Shoulders, Arms, Core, or Full Body Cardio—with target reps and rest timers.',
    meta: '5 guided plans · Adjustable reps',
    ctaLabel: 'Browse Routines',
    image: '/src/assets/images/mode_routine_plan_1797702119800.jpg',
    icon: ListChecks,
  },
];

interface ModeSelectorProps {
  bestChallengeReps: number;
  completedRoutines: number;
  onSelectMode: (mode: AppMode) => void;
}

export function ModeSelector({
  bestChallengeReps,
  completedRoutines,
  onSelectMode,
}: ModeSelectorProps) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {MODE_CARDS.map((card) => (
        <ModeCardItem
          key={card.id}
          card={card}
          statNote={
            card.id === 'challenge30'
              ? bestChallengeReps > 0
                ? `Best: ${bestChallengeReps} reps`
                : 'No record yet'
              : card.id === 'routine'
                ? `${completedRoutines} completed`
                : 'Unlimited reps'
          }
          onSelect={() => onSelectMode(card.id)}
        />
      ))}
    </div>
  );
}

function ModeCardItem({
  card,
  statNote,
  onSelect,
}: {
  card: ModeCardData;
  statNote: string;
  onSelect: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const Icon = card.icon;

  return (
    <article
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className="mode-card-premium group flex h-full cursor-pointer flex-col focus-visible:outline-2 focus-visible:outline-[#00FFD5]"
    >
      {/* 3D Artwork header */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#070D19]">
        {!failed ? (
          <img
            src={card.image}
            alt={card.title}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover opacity-90 transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0A1628] via-[#0F2A3A] to-[#06101B]">
            <Icon className="h-14 w-14 text-[#00FFD5]/60" />
          </div>
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09101D] via-[#09101D]/25 to-transparent"
        />
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          <div className="text-xs text-[#98ACC0]">{card.meta}</div>
          <h3 className="mt-1.5 font-display text-3xl font-bold tracking-wide text-[#ECF6FA] transition-colors group-hover:text-[#00FFD5]">
            {card.title}
          </h3>
          <p className="mt-1.5 text-sm font-medium text-[#CFE2F0]">
            {card.tagline}
          </p>
          <p className="mt-2.5 text-xs leading-relaxed text-[#98ACC0]">
            {card.description}
          </p>
        </div>

        <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/10 pt-4">
          <span className="font-telemetry text-xs text-[#98ACC0]">
            {statNote}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
            className="teal-button inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-xs"
          >
            <span>{card.ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
