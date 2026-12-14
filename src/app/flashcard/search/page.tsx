import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/nextauth";
import { searchUserContent } from "@/lib/search";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Layers, Search as SearchIcon } from "lucide-react";

export const metadata = {
  title: "Search | Memoize",
};

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>;
}

// The shell's "Search" destination: substring search over the signed-in
// user's collection titles and flashcard fronts/backs. The query rides the
// URL (?q=) so results are shareable and refreshable without client state.
const SearchPage = async ({ searchParams }: SearchPageProps) => {
  const session = await getAuthSession();
  if (!session?.user) {
    return redirect("/")
  }

  const { q } = await searchParams;
  const results = await searchUserContent(session.user.id, q);
  const totalMatches =
    results.collections.length +
    results.groups.reduce((sum, group) => sum + group.flashcards.length, 0);

  return (
    <div className="max-w-7xl mx-auto">
      <h2 className="text-3xl font-bold tracking-tighter">Search</h2>

      <form action="/flashcard/search" className="mt-6 flex gap-2">
        <Input
          type="search"
          name="q"
          defaultValue={results.query}
          placeholder="Search your collections and flashcards…"
          aria-label="Search query"
        />
        <Button type="submit" aria-label="Run search">
          <SearchIcon className="h-4 w-4" />
        </Button>
      </form>

      {results.query.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">
          Type a query above to search your collections and flashcards.
        </p>
      ) : totalMatches === 0 ? (
        <Card className="mt-6">
          <CardContent className="flex flex-col items-start gap-3 pt-6">
            <p className="text-sm text-muted-foreground">
              No results for &ldquo;{results.query}&rdquo;.
            </p>
            <Link
              href="/flashcard/create"
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Create a collection
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="mt-6 space-y-8">
          {results.collections.length > 0 && (
            <section aria-label="Matching collections">
              <h3 className="text-sm font-semibold text-muted-foreground">
                Collections ({results.collections.length})
              </h3>
              <div className="grid gap-4 mt-3 md:grid-cols-2 lg:grid-cols-3">
                {results.collections.map((collection) => (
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
                          {collection.flashcardCount} card
                          {collection.flashcardCount === 1 ? "" : "s"}
                        </p>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {results.groups.map((group) => (
            <section
              key={group.collectionId}
              aria-label={`Flashcards in ${group.collectionTitle}`}
            >
              <h3 className="text-sm font-semibold text-muted-foreground">
                <Link
                  href={`/flashcard/collections/${group.collectionId}`}
                  className="underline-offset-4 hover:underline"
                >
                  {group.collectionTitle} ({group.flashcards.length})
                </Link>
              </h3>
              <div className="grid gap-4 mt-3 md:grid-cols-2 lg:grid-cols-3">
                {group.flashcards.map((flashcard) => (
                  <Link
                    key={flashcard.id}
                    href={`/flashcard/collections/${group.collectionId}/flashcards/${flashcard.id}`}
                  >
                    <Card className="h-full transition-transform hover:-translate-y-1 hover:shadow-md">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-base font-semibold line-clamp-2">
                          {flashcard.front}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground line-clamp-3">
                          {flashcard.back}
                        </p>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

export default SearchPage
