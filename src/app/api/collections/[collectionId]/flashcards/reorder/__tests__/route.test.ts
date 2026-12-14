/** @jest-environment node */
import { PUT } from "../route";
import { getAuthSession } from "@/lib/nextauth";
import { prisma } from "@/lib/db";

jest.mock("@/lib/nextauth", () => ({
  getAuthSession: jest.fn(),
}));

const mockFindUnique = jest.fn();
const mockCount = jest.fn();
const mockFlashcardUpdate = jest.fn();
const mockTransaction = jest.fn();
jest.mock("@/lib/db", () => ({
  prisma: {
    collection: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
    },
    flashcard: {
      count: (...args: unknown[]) => mockCount(...args),
      update: (...args: unknown[]) => mockFlashcardUpdate(...args),
    },
    $transaction: (...args: unknown[]) => mockTransaction(...args),
  },
}));

const mockGetAuthSession = getAuthSession as jest.Mock;

function makeRequest(body: unknown) {
  return new Request("http://localhost/api/collections/c1/flashcards/reorder", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function routeParams() {
  return { params: Promise.resolve({ collectionId: "c1" }) };
}

describe("PUT /api/collections/[collectionId]/flashcards/reorder", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockGetAuthSession.mockResolvedValue({ user: { id: "user-1" } });
    mockFindUnique.mockResolvedValue({ id: "c1", userId: "user-1" });
  });

  it("rejects flashcard ids from a foreign collection and leaves positions untouched", async () => {
    mockCount.mockResolvedValue(1); // only 1 of the 2 ids belongs to c1

    const res = await PUT(
      makeRequest({ flashcardIds: ["own-card", "foreign-card"] }),
      routeParams()
    );

    expect(res.status).toBe(400);
    expect(mockTransaction).not.toHaveBeenCalled();
    expect(mockFlashcardUpdate).not.toHaveBeenCalled();
  });

  it("persists all position updates in a single transaction", async () => {
    mockCount.mockResolvedValue(2);
    mockTransaction.mockResolvedValue([]);

    const res = await PUT(
      makeRequest({ flashcardIds: ["card-b", "card-a"] }),
      routeParams()
    );

    expect(res.status).toBe(200);
    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockFlashcardUpdate).toHaveBeenNthCalledWith(1, {
      where: { id: "card-b" },
      data: { position: 1 },
    });
    expect(mockFlashcardUpdate).toHaveBeenNthCalledWith(2, {
      where: { id: "card-a" },
      data: { position: 2 },
    });
  });

  it("fails the whole request when the transaction rolls back", async () => {
    mockCount.mockResolvedValue(2);
    mockTransaction.mockRejectedValue(new Error("rollback"));

    const res = await PUT(
      makeRequest({ flashcardIds: ["card-a", "card-b"] }),
      routeParams()
    );

    expect(res.status).toBe(500);
    // The single rejected transaction is the only write path.
    expect(mockTransaction).toHaveBeenCalledTimes(1);
  });

  it("returns 404 for a collection the session user does not own", async () => {
    mockFindUnique.mockResolvedValue(null);

    const res = await PUT(
      makeRequest({ flashcardIds: ["card-a"] }),
      routeParams()
    );

    expect(res.status).toBe(404);
    expect(mockCount).not.toHaveBeenCalled();
  });

  it("returns 400 for duplicate ids", async () => {
    const res = await PUT(
      makeRequest({ flashcardIds: ["card-a", "card-a"] }),
      routeParams()
    );

    expect(res.status).toBe(400);
    expect(mockCount).not.toHaveBeenCalled();
  });
});
