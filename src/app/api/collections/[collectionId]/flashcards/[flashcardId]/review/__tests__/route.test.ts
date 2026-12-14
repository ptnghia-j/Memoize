/** @jest-environment node */
import { POST } from "../route";
import { getAuthSession } from "@/lib/nextauth";
import { prisma } from "@/lib/db";

jest.mock("@/lib/nextauth", () => ({
  getAuthSession: jest.fn(),
}));

const mockCollectionFindUnique = jest.fn();
const mockFlashcardFindFirst = jest.fn();
const mockRecordCreate = jest.fn();
const mockFlashcardUpdate = jest.fn();
const mockTransaction = jest.fn();
jest.mock("@/lib/db", () => ({
  prisma: {
    collection: {
      findUnique: (...args: unknown[]) => mockCollectionFindUnique(...args),
    },
    flashcard: {
      findFirst: (...args: unknown[]) => mockFlashcardFindFirst(...args),
      update: (...args: unknown[]) => mockFlashcardUpdate(...args),
    },
    reviewRecord: {
      create: (...args: unknown[]) => mockRecordCreate(...args),
    },
    $transaction: (...args: unknown[]) => mockTransaction(...args),
  },
}));

const mockGetAuthSession = getAuthSession as jest.Mock;

function makeRequest(body: unknown) {
  return new Request("http://localhost/api/collections/c1/flashcards/f1/review", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function routeParams() {
  return { params: Promise.resolve({ collectionId: "c1", flashcardId: "f1" }) };
}

// The card the route reads its SM-2 state from.
const dueCard = {
  id: "f1",
  collectionId: "c1",
  easeFactor: 2.5,
  intervalDays: 10,
  repetitions: 3,
};

describe("POST /api/collections/[collectionId]/flashcards/[flashcardId]/review", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockGetAuthSession.mockResolvedValue({ user: { id: "user-1" } });
    mockCollectionFindUnique.mockResolvedValue({ id: "c1", userId: "user-1" });
    mockFlashcardFindFirst.mockResolvedValue(dueCard);
    mockRecordCreate.mockResolvedValue({ id: "rr1" });
    mockFlashcardUpdate.mockResolvedValue({
      id: "f1",
      intervalDays: 25,
      easeFactor: 2.5,
      repetitions: 4,
      dueAt: new Date(),
    });
    mockTransaction.mockImplementation(async (writes: Promise<unknown>[]) => Promise.all(writes));
  });

  it("writes one ReviewRecord and the SM-2 card state in a single transaction", async () => {
    const res = await POST(makeRequest({ grade: 2 }), routeParams());

    expect(res.status).toBe(200);
    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockRecordCreate).toHaveBeenCalledWith({
      data: {
        flashcardId: "f1",
        userId: "user-1",
        grade: 2,
        reviewedAt: expect.any(Date),
      },
    });
    // good on a mature card multiplies the interval by the ease (10 × 2.5).
    expect(mockFlashcardUpdate).toHaveBeenCalledWith({
      where: { id: "f1" },
      data: {
        easeFactor: 2.5,
        intervalDays: 25,
        repetitions: 4,
        dueAt: expect.any(Date),
        lastReviewedAt: expect.any(Date),
      },
    });
    const body = await res.json();
    expect(body.intervalDays).toBe(25);
    expect(body.dueAt).toEqual(expect.any(String));
  });

  it("returns 404 and writes nothing for a collection the session user does not own", async () => {
    mockCollectionFindUnique.mockResolvedValue(null);

    const res = await POST(makeRequest({ grade: 2 }), routeParams());

    expect(res.status).toBe(404);
    expect(mockTransaction).not.toHaveBeenCalled();
    expect(mockRecordCreate).not.toHaveBeenCalled();
  });

  it("returns 404 and writes nothing for a flashcard from a foreign collection", async () => {
    mockFlashcardFindFirst.mockResolvedValue(null);

    const res = await POST(makeRequest({ grade: 2 }), routeParams());

    expect(res.status).toBe(404);
    expect(mockTransaction).not.toHaveBeenCalled();
    expect(mockFlashcardUpdate).not.toHaveBeenCalled();
  });

  it("returns 400 for an invalid grade and never reaches the database", async () => {
    const res = await POST(makeRequest({ grade: 9 }), routeParams());

    expect(res.status).toBe(400);
    expect(mockCollectionFindUnique).not.toHaveBeenCalled();
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it("returns 400 for a non-integer grade", async () => {
    const res = await POST(makeRequest({ grade: 1.5 }), routeParams());

    expect(res.status).toBe(400);
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it("returns 400 for unexpected fields (strict schema)", async () => {
    const res = await POST(makeRequest({ grade: 2, easeFactor: 99 }), routeParams());

    expect(res.status).toBe(400);
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it("fails the whole request when the transaction rolls back — the card state is untouched", async () => {
    mockTransaction.mockRejectedValue(new Error("rollback"));

    const res = await POST(makeRequest({ grade: 2 }), routeParams());

    expect(res.status).toBe(500);
    // The single rejected transaction is the only write path: nothing commits.
    expect(mockTransaction).toHaveBeenCalledTimes(1);
  });

  it("returns 401 without a session", async () => {
    mockGetAuthSession.mockResolvedValue(null);

    const res = await POST(makeRequest({ grade: 2 }), routeParams());

    expect(res.status).toBe(401);
    expect(mockCollectionFindUnique).not.toHaveBeenCalled();
  });
});
