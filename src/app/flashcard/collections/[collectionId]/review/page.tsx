import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getAuthSession } from "@/lib/nextauth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { ReviewSession } from "./_components/review-session";

// Cards per review session, so a large collection stays one sitting.
const SESSION_CAP = 20;

const ReviewPage = async (props: {
  params: Promise<{ collectionId: string }>;
}) => {
  const params = await props.params;

  const session = await getAuthSession();
  if (!session?.user) {
    return redirect("/");
  }

  // Ownership check, matching sibling collection pages.
  const collection = await prisma.collection.findUnique({
    where: {
      id: params.collectionId,
      userId: session.user.id,
    },
  });
  if (!collection) {
    return redirect("/");
  }

  // Due queue: never-studied cards (dueAt null) plus anything scheduled
  // for now or earlier, oldest first, capped per session.
  const now = new Date();
  const dueFlashcards = await prisma.flashcard.findMany({
    where: {
      collectionId: collection.id,
      OR: [
        { dueAt: null },
        { dueAt: { lte: now } },
      ],
    },
    orderBy: {
      createdAt: "asc",
    },
    take: SESSION_CAP,
  });

  return (
    <div className="p-6">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-y-2">
          <h1 className="text-2xl font-medium flex items-center gap-x-2">
            <GraduationCap className="h-6 w-6" />
            Review: {collection.title}
          </h1>
          {dueFlashcards.length > 0 && (
            <span className="text-sm text-slate-700">
              {dueFlashcards.length} card{dueFlashcards.length === 1 ? "" : "s"} to review. Flip each card, then grade how well you knew it.
            </span>
          )}
        </div>
        <Button variant="ghost" asChild>
          <Link href={`/flashcard/collections/${collection.id}`}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to collection
          </Link>
        </Button>
      </div>

      <div className="mt-8">
        {dueFlashcards.length === 0 ? (
          <Card className="max-w-xl mx-auto">
            <CardHeader>
              <CardTitle>Nothing is due right now</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Spaced repetition has spread your cards out — the next cards come due on their
                scheduled days. Come back then, or reset the collection to study everything now.
              </p>
              <ReviewSession
                collectionId={collection.id}
                collectionTitle={collection.title}
                flashcards={[]}
              />
            </CardContent>
          </Card>
        ) : (
          <ReviewSession
            collectionId={collection.id}
            collectionTitle={collection.title}
            flashcards={dueFlashcards.map((flashcard) => ({
              id: flashcard.id,
              front: flashcard.front,
              back: flashcard.back,
            }))}
          />
        )}
      </div>
    </div>
  );
};

export default ReviewPage;
