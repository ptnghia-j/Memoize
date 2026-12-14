import {
  answerCurrentQuestion,
  createQuizSession,
  currentQuestion,
  type QuizSessionState,
} from "../quiz-session";
import type { QuizQuestion } from "@/lib/quiz";

function makeQuestion(overrides: Partial<QuizQuestion> = {}): QuizQuestion {
  return {
    question: "Capital of France?",
    options: ["Paris", "Lyon", "Marseille", "Nice"],
    answer: "Paris",
    category: "Your flashcards",
    difficulty: "flashcard",
    ...overrides,
  };
}

function makeState(questions: QuizQuestion[]): QuizSessionState {
  return createQuizSession(questions);
}

describe("createQuizSession", () => {
  it("starts at the first question with a zero score", () => {
    const state = makeState([makeQuestion(), makeQuestion()]);

    expect(state).toMatchObject({
      currentIndex: 0,
      score: 0,
      status: "active",
      questions: expect.any(Array),
    });
  });
});

describe("currentQuestion", () => {
  it("returns the question at the cursor", () => {
    const second = makeQuestion({ question: "Capital of Japan?" });
    const state: QuizSessionState = {
      ...makeState([makeQuestion(), second]),
      currentIndex: 1,
    };

    expect(currentQuestion(state).question).toBe("Capital of Japan?");
  });
});

describe("answerCurrentQuestion", () => {
  it("scores a correct answer and advances to the next question", () => {
    const state = makeState([makeQuestion(), makeQuestion({ question: "Q2" })]);

    const result = answerCurrentQuestion(state, 0);

    expect(result.isCorrect).toBe(true);
    expect(result.state.score).toBe(1);
    expect(result.state.currentIndex).toBe(1);
    expect(result.state.status).toBe("active");
  });

  it("does not score a wrong answer but still advances", () => {
    const state = makeState([makeQuestion(), makeQuestion({ question: "Q2" })]);

    const result = answerCurrentQuestion(state, 1);

    expect(result.isCorrect).toBe(false);
    expect(result.state.score).toBe(0);
    expect(result.state.currentIndex).toBe(1);
  });

  it("accumulates scores across answers", () => {
    let state = makeState([makeQuestion(), makeQuestion(), makeQuestion()]);

    state = answerCurrentQuestion(state, 0).state; // correct
    state = answerCurrentQuestion(state, 1).state; // wrong
    state = answerCurrentQuestion(state, 0).state; // correct

    expect(state.score).toBe(2);
    expect(state.status).toBe("complete");
  });

  it("marks the session complete after the last question", () => {
    const state = makeState([makeQuestion()]);

    const result = answerCurrentQuestion(state, 3);

    expect(result.state.status).toBe("complete");
    expect(result.state.currentIndex).toBe(0);
  });

  it("does not mutate the previous state", () => {
    const state = makeState([makeQuestion()]);

    answerCurrentQuestion(state, 0);

    expect(state.score).toBe(0);
    expect(state.status).toBe("active");
  });

  it("rejects an out-of-range option index", () => {
    const state = makeState([makeQuestion()]);

    expect(() => answerCurrentQuestion(state, 4)).toThrow("out of range");
    expect(() => answerCurrentQuestion(state, -1)).toThrow("out of range");
  });

  it("rejects answers to a completed session", () => {
    const state = makeState([makeQuestion()]);
    const completed = answerCurrentQuestion(state, 0).state;

    expect(() => answerCurrentQuestion(completed, 0)).toThrow("complete");
  });
});
