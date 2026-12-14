import type { CollectionMastery } from "@/lib/statistics";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface CollectionMasteryListProps {
  mastery: CollectionMastery[];
}

const CollectionMasteryList = ({ mastery }: CollectionMasteryListProps) => (
  <Card>
    <CardHeader className="pb-2">
      <CardTitle className="text-base font-semibold">Collection mastery</CardTitle>
      <p className="text-sm text-muted-foreground">Share of cards studied at least once</p>
    </CardHeader>
    <CardContent className="flex flex-col gap-4">
      {mastery.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No collections yet — create one to start tracking mastery.
        </p>
      ) : (
        mastery.map((collection) => (
          <div key={collection.id}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-medium truncate">{collection.title}</span>
              <span className="text-sm text-muted-foreground tabular-nums shrink-0">
                {collection.startedCards}/{collection.totalCards} · {Math.round(collection.masteryShare * 100)}%
              </span>
            </div>
            <div
              className="mt-1.5 h-3 rounded-full bg-muted overflow-hidden"
              role="progressbar"
              aria-valuenow={Math.round(collection.masteryShare * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${collection.title} mastery`}
            >
              <div className="h-full rounded-full bg-primary" style={{ width: `${collection.masteryShare * 100}%` }} />
            </div>
          </div>
        ))
      )}
    </CardContent>
  </Card>
);

export default CollectionMasteryList;
