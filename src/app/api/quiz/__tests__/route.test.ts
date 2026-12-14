/** @jest-environment node */
import { POST } from "../route";

function makeRequest(body: Record<string, unknown>) {
  return new Request("http://localhost/api/quiz", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function mockTriviaApi(results: unknown[]) {
  return jest.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ response_code: 0, results }),
  });
}

describe("POST /api/quiz", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("decodes questions containing a bare % without throwing", async () => {
    const questionWithBarePercent = "50% of 100 is what?";
    global.fetch = mockTriviaApi([
      {
        question: questionWithBarePercent,
        correct_answer: "100%",
        incorrect_answers: ["50%"],
        category: "Math",
        difficulty: "easy",
      },
    ]) as unknown as typeof fetch;

    const res = await POST(makeRequest({ amount: 1 }));

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.questions).toHaveLength(1);
    // Malformed percent escapes degrade to the entity-replaced raw string.
    expect(json.questions[0].question).toBe(questionWithBarePercent);
    expect(json.questions[0].category).toBe("Math");
  });

  it("decodes HTML entities in answers", async () => {
    global.fetch = mockTriviaApi([
      {
        question: "He said &quot;hello&quot;",
        correct_answer: "A &amp; B",
        incorrect_answers: ["C &#039; D"],
        category: "Science &amp; Nature",
        difficulty: "easy",
      },
    ]) as unknown as typeof fetch;

    const res = await POST(makeRequest({ amount: 1 }));

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.questions[0].question).toBe('He said "hello"');
    expect(json.questions[0].answer).toBe("A & B");
    // The category chip renders plain text, so its entity must be decoded.
    expect(json.questions[0].category).toBe("Science & Nature");
  });
});
