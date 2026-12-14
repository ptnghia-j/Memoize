import { z } from "zod";
import type { QuizQuestion } from "@/lib/quiz";

// Shape the /api/quiz response arrives in. Unknown data starts unknown and
// passes this schema before the game ever sees it.
const quizResponseSchema = z.object({
  questions: z.array(
    z.object({
      question: z.string(),
      options: z.array(z.string()),
      answer: z.string(),
      category: z.string(),
      difficulty: z.string(),
    }),
  ),
});

export class QuizApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "QuizApiError";
  }
}

export async function fetchQuizQuestions(
  fetchJson: (body: Record<string, never>) => Promise<unknown> = defaultFetch,
): Promise<QuizQuestion[]> {
  const body = await fetchJson({});
  const parsed = quizResponseSchema.safeParse(body);
  if (!parsed.success) {
    throw new QuizApiError(502, "Malformed quiz response");
  }
  return parsed.data.questions;
}

function defaultFetch(body: Record<string, never>): Promise<unknown> {
  return fetch("/api/quiz", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }).then(async (res) => {
    if (!res.ok) {
      throw new QuizApiError(res.status, `Quiz request failed: ${res.status}`);
    }
    return res.json();
  });
}
