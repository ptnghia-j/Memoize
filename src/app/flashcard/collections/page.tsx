import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getAuthSession } from "@/lib/nextauth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Layers } from "lucide-react";

export const metadata = {
  title: "Collections | Memoize",
};

// The shell's "Collections" destination: every collection the signed-in user
// owns, newest first, linking into each collection's study page.
const CollectionsPage = async () => {
  const session = await getAuthSession()
  if (!session?.user) {
    return redirect('/')
  }

  const collections = await prisma.collection.findMany({
    where: { userId: session.user.id },
    include: { _count: { select: { flashcards: true } } },
    orderBy: { createdAt: "desc" },
  })

  return (
    <div className="max-w-7xl mx-auto">
      <h2 className="text-3xl font-bold tracking-tighter">Collections</h2>

      {collections.length === 0 ? (
        <Card className="mt-6">
          <CardContent className="flex flex-col items-start gap-3 pt-6">
            <p className="text-sm text-muted-foreground">
              You have no collections yet.
            </p>
            <Link
              href="/flashcard/create"
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Create your first collection
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 mt-6 md:grid-cols-2 lg:grid-cols-3">
          {collections.map((collection) => (
            <Link
              key={collection.id}
              href={`/flashcard/collections/${collection.id}`}
            >
              <Card className="h-full transition-transform hover:-translate-y-1 hover:shadow-md">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-lg font-bold line-clamp-1">
                    {collection.title}
                  </CardTitle>
                  <Layers className="h-5 w-5 text-muted-foreground shrink-0" />
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    {collection._count.flashcards} card
                    {collection._count.flashcards === 1 ? "" : "s"}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export default CollectionsPage
