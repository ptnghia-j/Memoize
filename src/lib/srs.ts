// Pure SM-2 spaced-repetition scheduler (Deliverable 2).
// No database, no clock reads — `now` is injected so the math is fully unit-testable.
//
// Grades follow the four-button self-assessment used by the review UI:
//   0 again · 1 hard · 2 good · 3 easy
//
// Rules (locked by spec art_vMULypRP):
//   - again resets interval AND repetitions; ease drops 0.2
//   - hard advances cautiously (interval × 1.2, min 1 day); ease drops 0.15
//   - good multiplies the interval by the current ease (1 → 6 → ×ease stepping)
//   - easy multiplies the interval with an easy bonus and bumps ease +0.15
//   - ease never drops below 1.3
//   - new cards (interval 0) schedule from the review time

export const GRADES = { again: 0, hard: 1, good: 2, easy: 3 } as const;

export type Grade = (typeof GRADES)[keyof typeof GRADES];

export const MIN_EASE = 1.3;
const AGAIN_EASE_PENALTY = 0.2;
const HARD_EASE_PENALTY = 0.15;
const EASY_EASE_BONUS = 0.15;
const HARD_FACTOR = 1.2;
const EASY_BONUS = 1.3;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface SrsState {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
}

export interface ScheduledCard extends SrsState {
  dueAt: Date;
  lastReviewedAt: Date;
}

function clampEase(ease: number): number {
  return Math.max(MIN_EASE, Math.round(ease * 100) / 100);
}

// Interval in days granted for a card the learner already knows (repetitions > 0).
function matureInterval(intervalDays: number, ease: number, grade: Grade): number {
  switch (grade) {
    case GRADES.hard:
      return Math.max(1, Math.round(intervalDays * HARD_FACTOR));
    case GRADES.good:
      return Math.round(intervalDays * ease);
    case GRADES.easy:
      return Math.round(Math.max(intervalDays * ease * EASY_BONUS, intervalDays + 1));
    default:
      return 0;
  }
}

export function scheduleReview(state: SrsState, grade: Grade, now: Date = new Date()): ScheduledCard {
  const { easeFactor, intervalDays, repetitions } = state;

  let nextEase = easeFactor;
  let nextInterval = 0;
  let nextRepetitions = repetitions;

  if (grade === GRADES.again) {
    // Failed: back to square one, due again immediately.
    nextEase = clampEase(easeFactor - AGAIN_EASE_PENALTY);
    nextRepetitions = 0;
    nextInterval = 0;
  } else {
    nextRepetitions = repetitions + 1;
    // Classic SM-2 stepping: I(1) = 1 (3 for easy), I(2) = 6 (8 for easy),
    // then I(n) = I(n-1) × factor. `repetitions` counts successful reviews.
    if (repetitions === 0) {
      nextInterval = grade === GRADES.easy ? 3 : 1;
    } else if (repetitions === 1) {
      nextInterval = grade === GRADES.easy ? 8 : grade === GRADES.hard ? 1 : 6;
    } else {
      nextInterval = matureInterval(intervalDays, easeFactor, grade);
    }
    if (grade === GRADES.hard) {
      nextEase = clampEase(easeFactor - HARD_EASE_PENALTY);
    } else if (grade === GRADES.easy) {
      nextEase = clampEase(easeFactor + EASY_EASE_BONUS);
    }
  }

  return {
    easeFactor: nextEase,
    intervalDays: nextInterval,
    repetitions: nextRepetitions,
    lastReviewedAt: now,
    // Interval 0 means due right away; otherwise due exactly N days out.
    dueAt: new Date(now.getTime() + nextInterval * DAY_MS),
  };
}
