import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlarmClock } from "lucide-react";

// Server component: the count is computed on the dashboard page and passed in.
const DueTodayCard = ({
  dueCount,
  earliestCollection,
}: {
  dueCount: number;
  earliestCollection: { id: string; title: string } | null;
}) => {
  const content = (
    <>
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-2xl font-bold">Due today</CardTitle>
        <AlarmClock size={28} strokeWidth={2.5} />
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          {earliestCollection
            ? `${dueCount} card${dueCount === 1 ? "" : "s"} to review. Start with “${earliestCollection.title}”.`
            : "No cards are due today. Add some to a collection to start studying."}
        </p>
      </CardContent>
    </>
  );

  if (earliestCollection) {
    return (
      <Link
        href={`/flashcard/collections/${earliestCollection.id}/review`}
        className="block rounded-lg hover:opacity-70"
      >
        <Card>{content}</Card>
      </Link>
    );
  }

  return <Card>{content}</Card>;
};

export default DueTodayCard;
