import { prisma } from "./db";

export interface SearchedCollection {
  id: string;
  title: string;
  flashcardCount: number;
}

export interface SearchedFlashcard {
  id: string;
  front: string;
  back: string;
  collectionId: string;
  collectionTitle: string;
}

export interface FlashcardGroup {
  collectionId: string;
  collectionTitle: string;
  flashcards: SearchedFlashcard[];
}

export interface SearchResults {
  query: string;
  collections: SearchedCollection[];
  groups: FlashcardGroup[];
}

// Pure: groups flashcard hits by their parent collection so the page renders
// one section per collection without re-sorting in JSX.
export function groupFlashcardsByCollection(
  flashcards: SearchedFlashcard[]
): FlashcardGroup[] {
  const byCollection = new Map<string, FlashcardGroup>();
  for (const card of flashcards) {
    const group = byCollection.get(card.collectionId) ?? {
      collectionId: card.collectionId,
      collectionTitle: card.collectionTitle,
      flashcards: [],
    };
    group.flashcards.push(card);
    byCollection.set(card.collectionId, group);
  }
  return Array.from(byCollection.values());
}

// Every query is scoped to the session user: the collection where-clause
// filters on userId and the flashcard where-clause filters through the
// parent collection's userId, so another user's content can never match.
export async function searchUserContent(
  userId: string,
  query: string | undefined | null
): Promise<SearchResults> {
  const term = query?.trim() ?? "";
  if (term.length === 0) {
    return { query: "", collections: [], groups: [] };
  }

  const insensitive = { contains: term, mode: "insensitive" as const };

  const [collections, flashcards] = await Promise.all([
    prisma.collection.findMany({
      where: {
        userId,
        title: insensitive,
      },
      include: { _count: { select: { flashcards: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.flashcard.findMany({
      where: {
        collection: { userId },
        OR: [{ front: insensitive }, { back: insensitive }],
      },
      include: {
        collection: { select: { id: true, title: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  return {
    query: term,
    collections: collections.map((collection) => ({
      id: collection.id,
      title: collection.title,
      flashcardCount: collection._count.flashcards,
    })),
    groups: groupFlashcardsByCollection(
      flashcards.map((card) => ({
        id: card.id,
        front: card.front,
        back: card.back,
        collectionId: card.collection.id,
        collectionTitle: card.collection.title,
      }))
    ),
  };
}
