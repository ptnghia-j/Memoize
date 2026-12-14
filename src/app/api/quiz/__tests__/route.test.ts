/** @jest-environment node */
import { POST } from "../route";
import { getAuthSession } from "@/lib/nextauth";
import { prisma } from "@/lib/db";

jest.mock("@/lib/nextauth", () => ({
  getAuthSession: jest.fn(),
}));

const mockFlashcardFindMany = jest.fn();
jest.mock("@/lib/db", () => ({
  prisma: {
    flashcard: {
      findMany: (...args: unknown[]) => mockFlashcardFindMany(...args),
    },
  },
}));

const mockGetAuthSession = getAuthSession as jest.Mock;

function makeRequest(body: Record<string, unknown>) {
  return new Request("http://localhost/api/quiz", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

const OWNED_CARDS = [
  { id: "f1", front: "Capital of France?", back: "Paris" },
  { id: "f2", front: "Capital of Japan?", back: "Tokyo" },
  { id: "f3", front: "Capital of Italy?", back: "Rome" },
  { id: "f4", front: "Capital of Spain?", back: "Madrid" },
  { id: "f5", front: "Capital of Peru?", back: "Lima" },
];

describe("POST /api/quiz", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockGetAuthSession.mockResolvedValue({ user: { id: "user-1" } });
    mockFlashcardFindMany.mockResolvedValue(OWNED_CARDS);
  });

  it("returns 401 without a session", async () => {
    mockGetAuthSession.mockResolvedValue(null);

    const res = await POST(makeRequest({}));

    expect(res.status).toBe(401);
    expect(mockFlashcardFindMany).not.toHaveBeenCalled();
  });

  it("scopes card lookup to the session user's collections", async () => {
    const res = await POST(makeRequest({}));

    expect(res.status).toBe(200);
    expect(mockFlashcardFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          collection: { userId: "user-1" },
        },
      })
    );
  });

  it("passes a requested collectionId into the owner-scoped where clause", async () => {
    await POST(makeRequest({ collectionId: "c1abcdefghij234567890" }));

    expect(mockFlashcardFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          collection: { userId: "user-1", id: "c1abcdefghij234567890" },
        },
      })
    );
  });

  it("returns an empty question list for a collection the user does not own", async () => {
    // Ownership is enforced by the where clause: another user's collection
    // matches no rows, so the same empty answer as an empty collection.
    mockFlashcardFindMany.mockResolvedValue([]);

    const res = await POST(makeRequest({ collectionId: "c1zzzzzzzzzzzzzzzzzzzz" }));

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.questions).toEqual([]);
  });

  it("generates questions from the user's real cards", async () => {
    const res = await POST(makeRequest({}));

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.questions).toHaveLength(5);

    const fronts = json.questions.map((q: { question: string }) => q.question);
    expect(fronts).toContain("Capital of France?");

    for (const q of json.questions) {
      expect(q.options).toHaveLength(4);
      expect(q.options).toContain(q.answer);
      // Distractors come from the other cards' backs, never from thin air.
      const others = OWNED_CARDS.filter((c) => c.back !== q.answer).map(
        (c) => c.back
      );
      for (const option of q.options) {
        if (option !== q.answer) {
          expect(others).toContain(option);
        }
      }
    }
  });

  it("returns 400 for unexpected fields (strict schema)", async () => {
    const res = await POST(makeRequest({ amount: 10 }));

    expect(res.status).toBe(400);
    expect(mockFlashcardFindMany).not.toHaveBeenCalled();
  });

  it("returns 400 for a malformed collectionId", async () => {
    const res = await POST(makeRequest({ collectionId: "not-a-cuid" }));

    expect(res.status).toBe(400);
    expect(mockFlashcardFindMany).not.toHaveBeenCalled();
  });

  it("returns 500 when the database query fails", async () => {
    mockFlashcardFindMany.mockRejectedValue(new Error("db down"));

    const res = await POST(makeRequest({}));

    expect(res.status).toBe(500);
  });
});
