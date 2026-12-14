import { fetchQuizQuestions, QuizApiError } from "../quiz-api";
import { seedFetch } from "@/test-support/seed-fetch";

seedFetch();

function mockFetchWith(status: number, body: unknown) {
  return jest.spyOn(global, "fetch").mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response);
}

const VALID_BODY = {
  questions: [
    {
      question: "Capital of France?",
      options: ["Paris", "Lyon", "Marseille", "Nice"],
      answer: "Paris",
      category: "Your flashcards",
      difficulty: "flashcard",
    },
  ],
};

describe("fetchQuizQuestions", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("POSTs to /api/quiz and maps the validated questions", async () => {
    const fetchMock = mockFetchWith(200, VALID_BODY);

    const questions = await fetchQuizQuestions();

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/quiz",
      expect.objectContaining({ method: "POST" }),
    );
    expect(questions).toHaveLength(1);
    expect(questions[0]).toEqual(VALID_BODY.questions[0]);
  });

  it("throws a 401 QuizApiError when signed out", async () => {
    mockFetchWith(401, null);

    const promise = fetchQuizQuestions();

    await expect(promise).rejects.toBeInstanceOf(QuizApiError);
    await fetchQuizQuestions().catch((error) => {
      expect((error as QuizApiError).status).toBe(401);
    });
  });

  it("throws for a malformed response body", async () => {
    mockFetchWith(200, { questions: [{ nope: true }] });

    await expect(fetchQuizQuestions()).rejects.toMatchObject({
      name: "QuizApiError",
      status: 502,
    });
  });

  it("propagates transport failures as errors", async () => {
    jest.spyOn(global, "fetch").mockRejectedValue(new TypeError("network down"));

    await expect(fetchQuizQuestions()).rejects.toBeInstanceOf(TypeError);
  });
});
