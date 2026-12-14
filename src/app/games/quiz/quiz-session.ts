import type { QuizQuestion } from "@/lib/quiz";

// Pure in-game quiz state: the overlay renders it, the world never touches it.
// Transitions are total functions so score accumulation is unit-testable
// without React or the network.

export type QuizStatus = "active" | "complete";

export interface QuizSessionState {
  questions: QuizQuestion[];
  currentIndex: number;
  score: number;
  status: QuizStatus;
}

export interface QuizAnswerResult {
  state: QuizSessionState;
  isCorrect: boolean;
}

// An index the player selected that is not one of the question's options is a
// caller bug: the game never offers such an option.
export function createQuizSession(questions: QuizQuestion[]): QuizSessionState {
  return { questions, currentIndex: 0, score: 0, status: "active" };
}

export function currentQuestion(state: QuizSessionState): QuizQuestion {
  return state.questions[state.currentIndex];
}

export function answerCurrentQuestion(
  state: QuizSessionState,
  optionIndex: number,
): QuizAnswerResult {
  if (state.status !== "active") {
    throw new Error("Quiz session is already complete");
  }

  const question = currentQuestion(state);
  if (optionIndex < 0 || optionIndex >= question.options.length) {
    throw new Error(`Option index ${optionIndex} out of range`);
  }

  const isCorrect = question.options[optionIndex] === question.answer;
  const isLastQuestion = state.currentIndex === state.questions.length - 1;

  return {
    state: {
      ...state,
      score: state.score + (isCorrect ? 1 : 0),
      currentIndex: isLastQuestion ? state.currentIndex : state.currentIndex + 1,
      status: isLastQuestion ? "complete" : "active",
    },
    isCorrect,
  };
}
