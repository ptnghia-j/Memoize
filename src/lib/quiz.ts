// Pure quiz-question generation from flashcards: no I/O, no clocks, no
// randomness of its own — a seeded shuffle keeps generation deterministic and
// testable, and the route owns the seed.

export interface QuizSourceCard {
  id: string;
  front: string;
  back: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  answer: string;
  category: string;
  difficulty: string;
}

// A 4-option multiple-choice question needs 3 distinct distractor answers;
// below that the question degrades to true/false-style, so the card is skipped.
const MIN_DISTRACTORS = 3;
const MAX_QUESTIONS = 10;

// A card is quizable only when at least three OTHER distinct answers exist in
// the pool to sample as distractors.
function quizableCards(cards: QuizSourceCard[]): QuizSourceCard[] {
  const distinctAnswers = new Set(
    cards
      .map((card) => card.back.trim())
      .filter((answer) => answer !== ""),
  );

  return cards.filter((card) => {
    const answer = card.back.trim();
    return (
      card.front.trim() !== "" &&
      answer !== "" &&
      distinctAnswers.size - 1 >= MIN_DISTRACTORS
    );
  });
}

// Fisher–Yates over a xorshift seed so the same seed yields the same order.
export function seededShuffle<T>(items: T[], seed: number): T[] {
  const shuffled = [...items];
  let state = seed >>> 0 || 1;
  const next = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 0xffffffff;
  };
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function generateQuizQuestions(
  cards: QuizSourceCard[],
  seed: number,
  maxQuestions: number = MAX_QUESTIONS,
): QuizQuestion[] {
  const usable = quizableCards(cards);
  const picked = seededShuffle(usable, seed).slice(0, maxQuestions);

  return picked.map((card, index) => {
    const answer = card.back.trim();
    // Distractors are distinct answers other than this card's own; when several
    // cards share an answer, one representative option is enough.
    const distractorPool = Array.from(
      new Set(
        usable
          .filter((other) => other.back.trim() !== answer)
          .map((other) => other.back.trim()),
      ),
    );
    const distractors = seededShuffle(distractorPool, seed + index + 1).slice(
      0,
      MIN_DISTRACTORS,
    );
    const options = seededShuffle([answer, ...distractors], seed + index + 1);

    return {
      question: card.front.trim(),
      options,
      answer,
      // The trivia schema's fields, filled from the card's own data.
      category: "Your flashcards",
      difficulty: "flashcard",
    };
  });
}
