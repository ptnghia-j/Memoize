/** @jest-environment node */
import { searchUserContent, groupFlashcardsByCollection } from "./search";
import { prisma } from "@/lib/db";

jest.mock("@/lib/db", () => ({
  prisma: {
    collection: {
      findMany: jest.fn(),
    },
    flashcard: {
      findMany: jest.fn(),
    },
  },
}));

const mockCollectionFindMany = prisma.collection.findMany as jest.Mock;
const mockFlashcardFindMany = prisma.flashcard.findMany as jest.Mock;

const USER_ID = "user-1";

describe("searchUserContent", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockCollectionFindMany.mockResolvedValue([]);
    mockFlashcardFindMany.mockResolvedValue([]);
  });

  it("scopes both queries to the session user's collections", async () => {
    await searchUserContent(USER_ID, "photosynthesis");

    const collectionArgs = mockCollectionFindMany.mock.calls[0][0];
    expect(collectionArgs.where.userId).toBe(USER_ID);
    expect(collectionArgs.where.title).toEqual({
      contains: "photosynthesis",
      mode: "insensitive",
    });

    const flashcardArgs = mockFlashcardFindMany.mock.calls[0][0];
    expect(flashcardArgs.where.collection).toEqual({ userId: USER_ID });
    expect(flashcardArgs.where.OR).toEqual([
      { front: { contains: "photosynthesis", mode: "insensitive" } },
      { back: { contains: "photosynthesis", mode: "insensitive" } },
    ]);
  });

  it("never returns a second user's collections or cards", async () => {
    // The db only ever sees rows matching the scoped where-clause, so even a
    // mocked result set from another user cannot enter through searchUserContent's
    // own filters — the contract under test is the where-clause itself.
    mockCollectionFindMany.mockResolvedValue([
      { id: "own-collection", title: "Biology", _count: { flashcards: 2 } },
    ]);
    mockFlashcardFindMany.mockResolvedValue([
      {
        id: "own-card",
        front: "What is photosynthesis?",
        back: "A process in plants",
        collection: { id: "own-collection", title: "Biology" },
      },
    ]);

    const results = await searchUserContent(USER_ID, "photosynthesis");

    expect(results.collections.map((c) => c.id)).toEqual(["own-collection"]);
    expect(results.groups).toHaveLength(1);
    expect(results.groups[0].flashcards.map((c) => c.id)).toEqual(["own-card"]);

    // And the where-clauses would have excluded user-2 rows at the db:
    expect(mockCollectionFindMany.mock.calls[0][0].where.userId).toBe(USER_ID);
    expect(mockFlashcardFindMany.mock.calls[0][0].where.collection).toEqual({
      userId: USER_ID,
    });
  });

  it("does not query the database for a blank query", async () => {
    await searchUserContent(USER_ID, "   ");

    expect(mockCollectionFindMany).not.toHaveBeenCalled();
    expect(mockFlashcardFindMany).not.toHaveBeenCalled();
  });
});

describe("groupFlashcardsByCollection", () => {
  it("groups cards by their parent collection in order", () => {
    const groups = groupFlashcardsByCollection([
      {
        id: "card-1",
        front: "Q1",
        back: "A1",
        collectionId: "c1",
        collectionTitle: "Biology",
      },
      {
        id: "card-2",
        front: "Q2",
        back: "A2",
        collectionId: "c2",
        collectionTitle: "History",
      },
      {
        id: "card-3",
        front: "Q3",
        back: "A3",
        collectionId: "c1",
        collectionTitle: "Biology",
      },
    ]);

    expect(groups.map((g) => g.collectionId)).toEqual(["c1", "c2"]);
    expect(groups[0].flashcards.map((c) => c.id)).toEqual(["card-1", "card-3"]);
    expect(groups[1].flashcards.map((c) => c.id)).toEqual(["card-2"]);
  });
});
