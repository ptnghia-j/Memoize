import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthSession } from "@/lib/nextauth";
import { prisma } from "@/lib/db";
import { generateQuizQuestions } from "@/lib/quiz";

const quizRequestSchema = z
  .object({
    // Omit collectionId to quiz across all of the user's collections.
    collectionId: z.string().cuid().optional(),
  })
  .strict();

// Quiz questions come from the signed-in user's own flashcards: question =
// card front, correct answer = card back, distractors = other cards' backs.
export async function POST(req: Request) {
  try {
    const session = await getAuthSession();

    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const parsed = quizRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid fields", fieldErrors: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { collectionId } = parsed.data;
    const cards = await prisma.flashcard.findMany({
      where: {
        collection: {
          userId: session.user.id,
          ...(collectionId ? { id: collectionId } : {}),
        },
      },
      select: { id: true, front: true, back: true },
    });

    // A collectionId that does not exist or belongs to another user yields no
    // cards — same empty answer as an empty collection, never a leak.
    const questions = generateQuizQuestions(cards, Date.now() % 2 ** 31);

    return NextResponse.json({ questions }, { status: 200 });
  } catch (error) {
    console.log("[QUIZ]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
