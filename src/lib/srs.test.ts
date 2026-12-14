import { GRADES, MIN_EASE, scheduleReview, type SrsState } from "./srs";

const NOW = new Date("2026-12-14T10:00:00.000Z");
const DAY_MS = 24 * 60 * 60 * 1000;

function mature(overrides: Partial<SrsState> = {}): SrsState {
  return {
    easeFactor: 2.5,
    intervalDays: 10,
    repetitions: 3,
    ...overrides,
  };
}

describe("scheduleReview (SM-2)", () => {
  it("again resets the interval and repetitions and is due immediately", () => {
    const next = scheduleReview(mature(), GRADES.again, NOW);

    expect(next.intervalDays).toBe(0);
    expect(next.repetitions).toBe(0);
    expect(next.dueAt.getTime()).toBe(NOW.getTime());
    expect(next.lastReviewedAt).toBe(NOW);
  });

  it("again drops the ease factor by 0.2", () => {
    const next = scheduleReview(mature({ easeFactor: 2.5 }), GRADES.again, NOW);

    expect(next.easeFactor).toBe(2.3);
  });

  it("good on a mature card multiplies the interval by the ease factor", () => {
    const next = scheduleReview(mature({ intervalDays: 10, easeFactor: 2.5 }), GRADES.good, NOW);

    expect(next.intervalDays).toBe(25);
    expect(next.dueAt.getTime()).toBe(NOW.getTime() + 25 * DAY_MS);
  });

  it("good steps a new card to 1 day and then to 6 days", () => {
    const first = scheduleReview({ easeFactor: 2.5, intervalDays: 0, repetitions: 0 }, GRADES.good, NOW);
    expect(first.intervalDays).toBe(1);

    const second = scheduleReview(first, GRADES.good, NOW);
    expect(second.intervalDays).toBe(6);
  });

  it("good leaves the ease factor unchanged", () => {
    const next = scheduleReview(mature({ easeFactor: 2.31 }), GRADES.good, NOW);

    expect(next.easeFactor).toBe(2.31);
  });

  it("easy bumps the ease factor by 0.15 and grants a longer interval than good", () => {
    const state = mature({ intervalDays: 10, easeFactor: 2.5 });
    const easy = scheduleReview(state, GRADES.easy, NOW);
    const good = scheduleReview(state, GRADES.good, NOW);

    expect(easy.easeFactor).toBe(2.65);
    expect(easy.intervalDays).toBeGreaterThan(good.intervalDays);
  });

  it("easy steps a new card to 3 days", () => {
    const next = scheduleReview({ easeFactor: 2.5, intervalDays: 0, repetitions: 0 }, GRADES.easy, NOW);

    expect(next.intervalDays).toBe(3);
  });

  it("hard advances the interval cautiously and drops the ease factor", () => {
    const next = scheduleReview(mature({ intervalDays: 10, easeFactor: 2.5 }), GRADES.hard, NOW);

    expect(next.intervalDays).toBe(12); // round(10 × 1.2)
    expect(next.easeFactor).toBe(2.35);
    expect(next.repetitions).toBe(4);
  });

  it("ease floors at 1.3 even after repeated failures", () => {
    let state: SrsState = { easeFactor: 1.35, intervalDays: 5, repetitions: 2 };
    state = scheduleReview(state, GRADES.again, NOW);
    expect(state.easeFactor).toBe(MIN_EASE);

    state = scheduleReview(state, GRADES.hard, NOW);
    expect(state.easeFactor).toBe(MIN_EASE);
  });

  it("new cards schedule from the injected now", () => {
    const next = scheduleReview(
      { easeFactor: 2.5, intervalDays: 0, repetitions: 0 },
      GRADES.good,
      NOW
    );

    expect(next.dueAt.getTime()).toBe(NOW.getTime() + DAY_MS);
    expect(next.repetitions).toBe(1);
  });

  it("a again-graded card can climb back through the stepping", () => {
    let state: SrsState = mature();
    state = scheduleReview(state, GRADES.again, NOW);
    state = scheduleReview(state, GRADES.good, NOW);
    expect(state.intervalDays).toBe(1);

    state = scheduleReview(state, GRADES.good, NOW);
    expect(state.intervalDays).toBe(6);
  });
});
