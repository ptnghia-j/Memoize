import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthSession } from "@/lib/nextauth";
import { prisma } from "@/lib/db";

// Body is intentionally empty: this resets the whole collection's schedule.
const resetSchema = z.object({}).strict();

// Reset every card in the collection so the whole set is studyable now:
// back to fresh SM-2 state with no due date (null = due in the next queue).
export async function POST(
  req: Request,
  { params }: { params: Promise<{ collectionId: string }> }
) {
  try {
    const { collectionId } = await params;
    const session = await getAuthSession();

    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid fields", fieldErrors: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const ownCollection = await prisma.collection.findUnique({
      where: {
        id: collectionId,
        userId: session.user.id,
      }
    });
    if (!ownCollection) {
      return new NextResponse("Not Found", { status: 404 });
    }

    await prisma.flashcard.updateMany({
      where: { collectionId },
      data: {
        easeFactor: 2.5,
        intervalDays: 0,
        repetitions: 0,
        dueAt: null,
        lastReviewedAt: null,
      },
    });

    return new NextResponse("Success", { status: 200 });
  } catch (error) {
    console.log("[REVIEW_RESET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
