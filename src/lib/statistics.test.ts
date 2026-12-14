// Query-layer tests for the statistics page. Records are seeded the way Prisma
// would return them for the session user (scoping proven via
// buildStatisticsQueries), then every aggregation is verified against hand
// counts. All dates are UTC for determinism.

import {
  buildInsights,
  buildStatisticsQueries,
  collectionMastery,
  distributionFromGroups,
  lastDayBuckets,
  reviewsPerDay,
  startOfUtcDay,
  STAT_WINDOW_DAYS,
} from "./statistics";

const NOW = new Date(Date.UTC(2026, 11, 14, 15, 30, 0)); // Dec 14 2026, mid-afternoon

function utcDay(dayOffsetFromToday: number, hour = 10): Date {
  return new Date(Date.UTC(2026, 11, 14 + dayOffsetFromToday, hour, 0, 0));
}

describe("buildStatisticsQueries", () => {
  it("scopes every query to the session user", () => {
    const queries = buildStatisticsQueries("user-1", NOW);

    expect(queries.totalReviews.userId).toBe("user-1");
    expect(queries.gradeGroups.userId).toBe("user-1");
    expect(queries.recentRecords.userId).toBe("user-1");
    expect(queries.cardsLearned.collection.userId).toBe("user-1");
    expect(queries.dueToday.collection.userId).toBe("user-1");
    expect(queries.startedByCollection.collection.userId).toBe("user-1");
  });

  it("windows recent records to the 14 days ending today", () => {
    const queries = buildStatisticsQueries("user-1", NOW);
    const expectedStart = startOfUtcDay(utcDay(-13));

    expect(queries.recentRecords.reviewedAt.gte).toEqual(expectedStart);
    expect(STAT_WINDOW_DAYS).toBe(14);
  });

  it("counts due-today as never-studied cards plus everything scheduled today or earlier", () => {
    const queries = buildStatisticsQueries("user-1", NOW);

    expect(queries.dueToday.OR).toEqual([
      { dueAt: null },
      { dueAt: { lte: new Date(startOfUtcDay(NOW).getTime() + 86_399_999) } },
    ]);
    expect(queries.startedByCollection.repetitions).toEqual({ gt: 0 });
    expect(queries.cardsLearned.intervalDays).toEqual({ gte: 1 });
  });
});

describe("lastDayBuckets", () => {
  it("returns 14 UTC-day buckets ending with today", () => {
    const buckets = lastDayBuckets(NOW, STAT_WINDOW_DAYS);

    expect(buckets).toHaveLength(14);
    expect(buckets[0].label).toBe("Dec 1");
    expect(buckets[13].label).toBe("Dec 14");
    expect(buckets[13].start).toEqual(startOfUtcDay(NOW));
  });

  it("keeps buckets contiguous", () => {
    const buckets = lastDayBuckets(NOW, STAT_WINDOW_DAYS);

    for (let i = 1; i < buckets.length; i += 1) {
      expect(buckets[i].start.getTime()).toBe(buckets[i - 1].end.getTime());
    }
  });
});

describe("reviewsPerDay", () => {
  it("counts seeded records into the right day bucket", () => {
    const buckets = lastDayBuckets(NOW, STAT_WINDOW_DAYS);
    // Today: 3 reviews · Dec 13: 1 · Dec 2: 2 · out of window (Nov 29): 1 ignored
    const seeded = [
      { grade: 2, reviewedAt: utcDay(0, 8) },
      { grade: 3, reviewedAt: utcDay(0, 12) },
      { grade: 0, reviewedAt: utcDay(0, 23) },
      { grade: 2, reviewedAt: utcDay(-1, 6) },
      { grade: 1, reviewedAt: utcDay(-12, 9) },
      { grade: 3, reviewedAt: utcDay(-12, 14) },
      { grade: 2, reviewedAt: utcDay(-15, 9) }, // outside the window
    ];

    const counts = reviewsPerDay(seeded, buckets);

    expect(counts[13]).toBe(3); // Dec 14
    expect(counts[12]).toBe(1); // Dec 13
    expect(counts[1]).toBe(2); // Dec 2
    expect(counts.reduce((a, b) => a + b, 0)).toBe(6);
    expect(counts[0]).toBe(0); // the Nov 29 record leaked into no bucket
  });

  it("places a record exactly at midnight into the later day", () => {
    const buckets = lastDayBuckets(NOW, STAT_WINDOW_DAYS);
    const counts = reviewsPerDay([{ grade: 2, reviewedAt: utcDay(-1, 0) }], buckets);

    expect(counts[12]).toBe(1);
    expect(counts[11]).toBe(0);
  });
});

describe("distributionFromGroups", () => {
  it("folds Prisma groupBy rows into the four-grade distribution", () => {
    const groups = [
      { grade: 0, _count: { grade: 7 } },
      { grade: 1, _count: { grade: 3 } },
      { grade: 2, _count: { grade: 12 } },
      { grade: 3, _count: { grade: 4 } },
    ];

    expect(distributionFromGroups(groups)).toEqual({ again: 7, hard: 3, good: 12, easy: 4 });
  });

  it("returns zeros for a user with no grade groups", () => {
    expect(distributionFromGroups([])).toEqual({ again: 0, hard: 0, good: 0, easy: 0 });
  });
});

describe("collectionMastery", () => {
  it("computes the share of started cards and sorts most-mastered first", () => {
    const mastery = collectionMastery([
      { id: "c2", title: "Half done", totalCards: 10, startedCards: 4 },
      { id: "c1", title: "Finished", totalCards: 5, startedCards: 5 },
      { id: "c3", title: "Empty", totalCards: 0, startedCards: 0 },
    ]);

    expect(mastery.map((m) => m.id)).toEqual(["c1", "c2", "c3"]);
    expect(mastery[0].masteryShare).toBe(1);
    expect(mastery[1].masteryShare).toBe(0.4);
    expect(mastery[2].masteryShare).toBe(0); // empty collection: 0, not NaN
  });
});

describe("buildInsights", () => {
  const base = {
    totalReviews: 20,
    dailyCounts: new Array(14).fill(0),
    distribution: { again: 2, hard: 3, good: 11, easy: 4 },
    cardsLearned: 8,
    dueToday: 5,
    mastery: collectionMastery([
      { id: "c1", title: "Spanish verbs", totalCards: 10, startedCards: 10 },
      { id: "c2", title: "Kanji radicals", totalCards: 20, startedCards: 4 },
    ]),
  };

  it("greets a user with no reviews and derives nothing else", () => {
    const insights = buildInsights({ ...base, totalReviews: 0 });

    expect(insights).toHaveLength(1);
    expect(insights[0].text).toMatch(/No reviews yet/i);
  });

  it("flags the least-started collection as needing attention", () => {
    const insights = buildInsights(base);
    const attention = insights.filter((i) => i.tone === "attention");

    expect(attention).toHaveLength(1);
    expect(attention[0].text).toContain("Kanji radicals");
    expect(attention[0].text).toContain("4 of 20");
  });

  it("warns when more than a quarter of grades are again", () => {
    const insights = buildInsights({
      ...base,
      distribution: { again: 6, hard: 3, good: 9, easy: 2 },
    });
    const again = insights.find((i) => i.text.includes("again"));

    expect(again?.tone).toBe("attention");
  });

  it("praises heavy easy use and a fully-started collection", () => {
    const insights = buildInsights({
      ...base,
      distribution: { again: 1, hard: 2, good: 6, easy: 11 },
      mastery: collectionMastery([
        { id: "c1", title: "Spanish verbs", totalCards: 10, startedCards: 10 },
        { id: "c2", title: "Kanji radicals", totalCards: 20, startedCards: 20 },
      ]),
    });
    const positive = insights.filter((i) => i.tone === "positive");

    expect(positive.length).toBeGreaterThanOrEqual(2);
  });

  it("keeps at most four insights", () => {
    const insights = buildInsights({ ...base, cardsLearned: 0 });

    expect(insights.length).toBeLessThanOrEqual(4);
  });
});
