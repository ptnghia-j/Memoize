/** @jest-environment node */
import { POST } from "../route";
import { getAuthSession } from "@/lib/nextauth";
import { prisma } from "@/lib/db";

jest.mock("@/lib/nextauth", () => ({
  getAuthSession: jest.fn(),
}));

const mockCollectionFindUnique = jest.fn();
const mockFlashcardUpdateMany = jest.fn();
jest.mock("@/lib/db", () => ({
  prisma: {
    collection: {
      findUnique: (...args: unknown[]) => mockCollectionFindUnique(...args),
    },
    flashcard: {
      updateMany: (...args: unknown[]) => mockFlashcardUpdateMany(...args),
    },
  },
}));

const mockGetAuthSession = getAuthSession as jest.Mock;

function makeRequest(body: unknown) {
  return new Request("http://localhost/api/collections/c1/review/reset", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function routeParams() {
  return { params: Promise.resolve({ collectionId: "c1" }) };
}

describe("POST /api/collections/[collectionId]/review/reset", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockGetAuthSession.mockResolvedValue({ user: { id: "user-1" } });
    mockCollectionFindUnique.mockResolvedValue({ id: "c1", userId: "user-1" });
    mockFlashcardUpdateMany.mockResolvedValue({ count: 5 });
  });

  it("resets every card in the collection to fresh SM-2 state", async () => {
    const res = await POST(makeRequest({}), routeParams());

    expect(res.status).toBe(200);
    expect(mockFlashcardUpdateMany).toHaveBeenCalledWith({
      where: { collectionId: "c1" },
      data: {
        easeFactor: 2.5,
        intervalDays: 0,
        repetitions: 0,
        dueAt: null,
        lastReviewedAt: null,
      },
    });
  });

  it("returns 404 for a collection the session user does not own", async () => {
    mockCollectionFindUnique.mockResolvedValue(null);

    const res = await POST(makeRequest({}), routeParams());

    expect(res.status).toBe(404);
    expect(mockFlashcardUpdateMany).not.toHaveBeenCalled();
  });

  it("returns 400 for unexpected fields (strict schema)", async () => {
    const res = await POST(makeRequest({ grade: 2 }), routeParams());

    expect(res.status).toBe(400);
    expect(mockFlashcardUpdateMany).not.toHaveBeenCalled();
  });

  it("returns 401 without a session", async () => {
    mockGetAuthSession.mockResolvedValue(null);

    const res = await POST(makeRequest({}), routeParams());

    expect(res.status).toBe(401);
    expect(mockFlashcardUpdateMany).not.toHaveBeenCalled();
  });
});
