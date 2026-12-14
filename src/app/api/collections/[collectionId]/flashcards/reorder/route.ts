import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthSession } from "@/lib/nextauth";
import { prisma } from "@/lib/db";

// Reorder accepts the flashcard ids in their final order; positions are
// derived server-side (1-based, matching positions assigned at creation).
const reorderSchema = z.object({
  flashcardIds: z.array(z.string().min(1)).min(1),
});

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ collectionId: string; }> }
) {
  try {
    const { collectionId } = await params;
    const session = await getAuthSession();

    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const parsed = reorderSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid fields", fieldErrors: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { flashcardIds } = parsed.data;

    // Reject duplicates up front — positions must be unambiguous.
    if (new Set(flashcardIds).size !== flashcardIds.length) {
      return new NextResponse("Duplicate flashcard ids", { status: 400 });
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

    // Every id must belong to this collection — never update by bare id.
    const ownedCount = await prisma.flashcard.count({
      where: {
        id: { in: flashcardIds },
        collectionId,
      }
    });

    if (ownedCount !== flashcardIds.length) {
      return new NextResponse("Flashcard does not belong to this collection", { status: 400 });
    }

    // Persist the whole reorder in one transaction: all updates or none.
    await prisma.$transaction(
      flashcardIds.map((flashcardId, index) =>
        prisma.flashcard.update({
          where: { id: flashcardId },
          data: { position: index + 1 },
        })
      )
    );

    return new NextResponse("Success", { status: 200 });
  } catch (error) {
    console.log("[REORDER]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
