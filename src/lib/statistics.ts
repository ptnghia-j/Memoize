// Pure statistics aggregation for the T17 statistics page.
// No database or clock reads — `now` and seeded records are injected, so every
// function here is unit-testable. The page (src/app/statistics/page.tsx) takes
// the where-shapes from buildStatisticsQueries and runs them through Prisma;
// because every shape embeds the session userId, records from other users can
// never reach the aggregation functions below.

export const GRADE_KEYS = ["again", "hard", "good", "easy"] as const;
export type GradeKey = (typeof GRADE_KEYS)[number];

export const STAT_WINDOW_DAYS = 14;

const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export interface ReviewSeed {
  grade: number;
  reviewedAt: Date;
}

export interface GradeGroup {
  grade: number;
  _count: { grade: number };
}

// Day boundaries are UTC: app servers (including Vercel) run in UTC, so this
// keeps bucketing deterministic and matches what tests seed.
export function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export interface DayBucket {
  start: Date;
  end: Date;
  label: string;
}

// `days` buckets ending with the day that contains `now`, oldest first.
export function lastDayBuckets(now: Date, days: number): DayBucket[] {
  const todayStart = startOfUtcDay(now).getTime();
  const buckets: DayBucket[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const start = new Date(todayStart - offset * DAY_MS);
    const end = new Date(start.getTime() + DAY_MS);
    buckets.push({ start, end, label: `${MONTHS[start.getUTCMonth()]} ${start.getUTCDate()}` });
  }
  return buckets;
}

// Count of records falling inside each bucket, aligned bucket-for-bucket.
export function reviewsPerDay(records: ReviewSeed[], buckets: DayBucket[]): number[] {
  return buckets.map(
    (bucket) => records.filter((r) => r.reviewedAt >= bucket.start && r.reviewedAt < bucket.end).length,
  );
}

// Aggregate Prisma's grade groupBy rows into a fixed four-key distribution.
// Unknown grades (shouldn't exist) are ignored rather than invented.
export function distributionFromGroups(groups: GradeGroup[]): Record<GradeKey, number> {
  const distribution: Record<GradeKey, number> = { again: 0, hard: 0, good: 0, easy: 0 };
  for (const group of groups) {
    const key = GRADE_KEYS[group.grade];
    if (key) distribution[key] += group._count.grade;
  }
  return distribution;
}

export interface CollectionSeed {
  id: string;
  title: string;
  totalCards: number;
  startedCards: number;
}

export interface CollectionMastery extends CollectionSeed {
  // Share of cards that have been studied at least once (repetitions > 0), 0..1.
  masteryShare: number;
}

export function collectionMastery(collections: CollectionSeed[]): CollectionMastery[] {
  return collections
    .map((collection) => ({
      ...collection,
      masteryShare: collection.totalCards === 0 ? 0 : collection.startedCards / collection.totalCards,
    }))
    .sort((a, b) => b.masteryShare - a.masteryShare);
}

export type InsightTone = "positive" | "neutral" | "attention";

export interface StatsInsight {
  tone: InsightTone;
  text: string;
}

export interface InsightInput {
  totalReviews: number;
  dailyCounts: number[];
  distribution: Record<GradeKey, number>;
  cardsLearned: number;
  dueToday: number;
  mastery: CollectionMastery[];
}

// Plain-language feedback derived only from the numbers above — no database,
// no clock. At most four insights, most actionable first.
export function buildInsights(input: InsightInput): StatsInsight[] {
  if (input.totalReviews === 0) {
    return [
      {
        tone: "neutral",
        text: "No reviews yet — open a collection and grade your first card to see your stats here.",
      },
    ];
  }

  const insights: StatsInsight[] = [];
  const busiest = Math.max(...input.dailyCounts);
  if (busiest > 0) {
    insights.push({
      tone: "neutral",
      text: `Your busiest day in the last two weeks had ${busiest} review${busiest === 1 ? "" : "s"}.`,
    });
  }

  const againShare = input.distribution.again / input.totalReviews;
  const easyShare = input.distribution.easy / input.totalReviews;
  if (againShare > 0.25) {
    insights.push({
      tone: "attention",
      text: `${Math.round(againShare * 100)}% of your grades were "again". Shorter, more frequent sessions help cards stick.`,
    });
  } else if (easyShare >= 0.5) {
    insights.push({
      tone: "positive",
      text: `Over half your grades were "easy" — your review intervals will grow quickly. Keep it up.`,
    });
  }

  const started = input.mastery.filter((m) => m.totalCards > 0);
  if (started.length > 0) {
    const weakest = started[started.length - 1];
    if (weakest.masteryShare < 1) {
      insights.push({
        tone: "attention",
        text: `"${weakest.title}" needs attention — ${weakest.startedCards} of ${weakest.totalCards} cards started.`,
      });
    } else {
      insights.push({
        tone: "positive",
        text: `Every card in "${weakest.title}" has been studied at least once.`,
      });
    }
  }

  if (input.cardsLearned === 0) {
    insights.push({
      tone: "neutral",
      text: "Grade a few cards good or better and they'll start earning day-long review intervals.",
    });
  } else if (input.dueToday > 0) {
    insights.push({
      tone: "neutral",
      text: `${input.dueToday} card${input.dueToday === 1 ? " is" : "s are"} due today — clearing them keeps your schedule on track.`,
    });
  }

  return insights.slice(0, 4);
}

// Where-shapes the statistics page executes through Prisma. Centralized here so
// a test can prove every query is scoped to the session user, including the
// flashcard queries that scope through the owning collection.
export interface StatisticsQueries {
  totalReviews: { userId: string };
  gradeGroups: { userId: string };
  recentRecords: { userId: string; reviewedAt: { gte: Date } };
  cardsLearned: { collection: { userId: string }; intervalDays: { gte: number } };
  dueToday: { collection: { userId: string }; OR: Array<{ dueAt: null } | { dueAt: { lte: Date } }> };
  startedByCollection: { collection: { userId: string }; repetitions: { gt: number } };
}

export function buildStatisticsQueries(userId: string, now: Date): StatisticsQueries {
  const windowStart = new Date(startOfUtcDay(now).getTime() - (STAT_WINDOW_DAYS - 1) * DAY_MS);
  const endOfToday = new Date(startOfUtcDay(now).getTime() + DAY_MS - 1);
  return {
    totalReviews: { userId },
    gradeGroups: { userId },
    recentRecords: { userId, reviewedAt: { gte: windowStart } },
    cardsLearned: { collection: { userId }, intervalDays: { gte: 1 } },
    dueToday: { collection: { userId }, OR: [{ dueAt: null }, { dueAt: { lte: endOfToday } }] },
    startedByCollection: { collection: { userId }, repetitions: { gt: 0 } },
  };
}
