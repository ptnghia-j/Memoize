import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthSession } from "@/lib/nextauth";
import { prisma } from "@/lib/db";
import { scheduleReview } from "@/lib/srs";

// Self-grade for the SM-2 scheduler: 0 again · 1 hard · 2 good · 3 easy.
// Literal union so the parsed value is a Grade, not a bare number.
const reviewSchema = z.object({
  grade: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
}).strict();

export async function POST(
  req: Request,
  { params }: { params: Promise<{ collectionId: string; flashcardId: string }> }
) {
  try {
    const { collectionId, flashcardId } = await params;
    const session = await getAuthSession();

    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const parsed = reviewSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid fields", fieldErrors: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    // Ownership: the collection must belong to the session user.
    const ownCollection = await prisma.collection.findUnique({
      where: {
        id: collectionId,
        userId: session.user.id,
      }
    });
    if (!ownCollection) {
      return new NextResponse("Not Found", { status: 404 });
    }

    // And the flashcard must belong to that collection — never update by bare id.
    const flashcard = await prisma.flashcard.findFirst({
      where: {
        id: flashcardId,
        collectionId,
      }
    });
    if (!flashcard) {
      return new NextResponse("Not Found", { status: 404 });
    }

    const reviewedAt = new Date();
    const next = scheduleReview(
      {
        easeFactor: flashcard.easeFactor,
        intervalDays: flashcard.intervalDays,
        repetitions: flashcard.repetitions,
      },
      parsed.data.grade,
      reviewedAt
    );

    // History and new scheduling state are written together: all or nothing.
    const [, updatedCard] = await prisma.$transaction([
      prisma.reviewRecord.create({
        data: {
          flashcardId,
          userId: session.user.id,
          grade: parsed.data.grade,
          reviewedAt,
        },
      }),
      prisma.flashcard.update({
        where: { id: flashcardId },
        data: {
          easeFactor: next.easeFactor,
          intervalDays: next.intervalDays,
          repetitions: next.repetitions,
          dueAt: next.dueAt,
          lastReviewedAt: next.lastReviewedAt,
        },
      }),
    ]);

    return NextResponse.json({
      dueAt: updatedCard.dueAt,
      intervalDays: updatedCard.intervalDays,
      easeFactor: updatedCard.easeFactor,
      repetitions: updatedCard.repetitions,
    });
  } catch (error) {
    console.log("[REVIEW]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
