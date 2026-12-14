import { getAuthSession } from "@/lib/nextauth";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

// Allowlist: only the fields the collection edit forms actually post.
const patchSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  isPublished: z.boolean().optional(),
  categoryId: z.string().optional().nullable(),
}).strict();

export async function PATCH (
  req: Request, 
  { params }: { params: Promise<{ collectionId: string }> }
) {
  try {
    const session = await getAuthSession();
    const { collectionId } = await params;

    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const parsed = patchSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({
        error: "Invalid fields",
        fieldErrors: parsed.error.flatten().fieldErrors,
      }, { status: 400 });
    }

    const existing = await prisma.collection.findUnique({
      where: { id: collectionId },
    });
    if (!existing || existing.userId !== session.user.id) {
      return new NextResponse("Not Found", { status: 404 });
    }

    const collection = await prisma.collection.update({
      where: {
        id: collectionId,
      },
      data: parsed.data,
    });
    return NextResponse.json(collection)
  } 
  catch (error) {
    console.log("[Collections]", error);
    return new NextResponse("Internal Error", { status: 500})
  }
}
