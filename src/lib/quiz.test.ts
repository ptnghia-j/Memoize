import { generateQuizQuestions, seededShuffle } from "./quiz";

function makeCards(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: `card-${i}`,
    front: `Question ${i}?`,
    back: `Answer ${i}`,
  }));
}

describe("seededShuffle", () => {
  it("returns the same order for the same seed", () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    expect(seededShuffle(items, 42)).toEqual(seededShuffle(items, 42));
  });

  it("returns a permutation of the input (no lost or duplicated items)", () => {
    const items = ["a", "b", "c", "d", "e"];
    const shuffled = seededShuffle(items, 7);
    expect([...shuffled].sort()).toEqual([...items].sort());
  });

  it("does not mutate the input array", () => {
    const items = [1, 2, 3];
    seededShuffle(items, 1);
    expect(items).toEqual([1, 2, 3]);
  });
});

describe("generateQuizQuestions", () => {
  it("builds questions from real cards: front is the question, back the answer", () => {
    const cards = makeCards(5);
    const questions = generateQuizQuestions(cards, 1);

    expect(questions).toHaveLength(5);
    // Shuffled order, so assert on membership and pairing, not position.
    for (const q of questions) {
      const source = cards.find((c) => c.front.trim() === q.question);
      expect(source).toBeDefined();
      expect(q.answer).toBe(source!.back);
      expect(q.options).toContain(q.answer);
    }
  });

  it("samples exactly 3 distinct distractors from other cards' answers", () => {
    const questions = generateQuizQuestions(makeCards(6), 2);

    for (const q of questions) {
      expect(q.options).toHaveLength(4);
      const unique = Array.from(new Set(q.options));
      expect(unique).toHaveLength(4); // no duplicate options
      const others = makeCards(6)
        .filter((c) => c.back !== q.answer)
        .map((c) => c.back);
      for (const distractor of unique) {
        if (distractor !== q.answer) {
          expect(others).toContain(distractor);
        }
      }
    }
  });

  it("is deterministic for a fixed seed", () => {
    const cards = makeCards(8);
    expect(generateQuizQuestions(cards, 123)).toEqual(
      generateQuizQuestions(cards, 123)
    );
  });

  it("caps the quiz at 10 questions", () => {
    expect(generateQuizQuestions(makeCards(20), 3)).toHaveLength(10);
  });

  it("returns no questions when the collection has fewer than 4 distinct answers", () => {
    const small = makeCards(3); // 3 cards, 3 distinct answers → 2 distractors max
    expect(generateQuizQuestions(small, 4)).toEqual([]);
  });

  it("skips cards with blank fronts or backs", () => {
    const cards = [
      ...makeCards(5),
      { id: "blank-front", front: "  ", back: "Answer X" },
      { id: "blank-back", front: "Question X?", back: "" },
    ];
    const questions = generateQuizQuestions(cards, 5);

    expect(questions.map((q) => q.question)).not.toContain("");
    expect(questions.map((q) => q.question)).not.toContain("  ");
    expect(questions.every((q) => q.answer !== "")).toBe(true);
  });

  it("treats answers differing only by surrounding whitespace as the same answer", () => {
    const cards = [
      { id: "a", front: "Q1", back: " Paris " },
      { id: "b", front: "Q2", back: "Paris" },
      { id: "c", front: "Q3", back: "Lyon" },
      { id: "d", front: "Q4", back: "Nice" },
      { id: "e", front: "Q5", back: "Bordeaux" },
    ];
    const questions = generateQuizQuestions(cards, 6);

    // The Paris card's options must not contain both " Paris " and "Paris".
    const paris = questions.find((q) => q.answer === "Paris");
    expect(paris).toBeDefined();
    expect(paris!.options.filter((o) => o.trim() === "Paris")).toHaveLength(1);
  });
});
