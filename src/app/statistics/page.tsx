import { getAuthSession } from "@/lib/nextauth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { AlarmClock, BookOpenCheck, GraduationCap } from "lucide-react";
import {
  buildInsights,
  buildStatisticsQueries,
  collectionMastery,
  distributionFromGroups,
  lastDayBuckets,
  reviewsPerDay,
  STAT_WINDOW_DAYS,
} from "@/lib/statistics";
import StatCard from "./_components/StatCard";
import ReviewsPerDayChart from "./_components/ReviewsPerDayChart";
import GradeDistribution from "./_components/GradeDistribution";
import CollectionMasteryList from "./_components/CollectionMasteryList";
import InsightsPanel from "./_components/InsightsPanel";
import { Empty } from "@/components/ui/empty";
import { Card } from "@/components/ui/card";

export const metadata = {
  title: "Statistics | Memoize",
};

// Server component. All queries run through buildStatisticsQueries so every
// where-shape embeds the session userId — other users' data cannot reach here.
const StatisticsPage = async () => {
  const session = await getAuthSession();
  if (!session?.user) {
    return redirect("/");
  }

  const now = new Date();
  const queries = buildStatisticsQueries(session.user.id, now);

  const [totalReviews, gradeGroups, recentRecords, cardsLearned, dueToday, collections, startedGroups] =
    await Promise.all([
      prisma.reviewRecord.count({ where: queries.totalReviews }),
      prisma.reviewRecord.groupBy({ by: ["grade"], where: queries.gradeGroups, _count: { grade: true } }),
      prisma.reviewRecord.findMany({
        where: queries.recentRecords,
        select: { grade: true, reviewedAt: true },
      }),
      prisma.flashcard.count({ where: queries.cardsLearned }),
      prisma.flashcard.count({ where: queries.dueToday }),
      prisma.collection.findMany({
        where: { userId: session.user.id },
        select: { id: true, title: true, _count: { select: { flashcards: true } } },
        orderBy: { createdAt: "asc" },
      }),
      prisma.flashcard.groupBy({
        by: ["collectionId"],
        where: queries.startedByCollection,
        _count: { _all: true },
      }),
    ]);

  const buckets = lastDayBuckets(now, STAT_WINDOW_DAYS);
  const dailyCounts = reviewsPerDay(recentRecords, buckets);
  const distribution = distributionFromGroups(gradeGroups);
  const startedByCollection = new Map(startedGroups.map((group) => [group.collectionId, group._count._all]));
  const mastery = collectionMastery(
    collections.map((collection) => ({
      id: collection.id,
      title: collection.title,
      totalCards: collection._count.flashcards,
      startedCards: startedByCollection.get(collection.id) ?? 0,
    })),
  );
  const insights = buildInsights({ totalReviews, dailyCounts, distribution, cardsLearned, dueToday, mastery });

  // Fully empty account: nothing studied AND nothing created yet.
  if (totalReviews === 0 && collections.length === 0) {
    return (
      <div className="max-w-7xl mx-auto">
        <h2 className="text-3xl font-bold tracking-tighter">Statistics</h2>
        <Card className="mt-4 overflow-hidden">
          <Empty label="Nothing to measure yet. Create a collection and review some cards to see your statistics here." />
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <h2 className="text-3xl font-bold tracking-tighter">Statistics</h2>

      <div className="grid gap-4 mt-4 md:grid-cols-3">
        <StatCard label="Total reviews" value={totalReviews} Icon={GraduationCap} />
        <StatCard label="Cards learned" value={cardsLearned} Icon={BookOpenCheck} />
        <StatCard label="Due today" value={dueToday} Icon={AlarmClock} />
      </div>

      <div className="grid gap-4 mt-4 md:grid-cols-2">
        <ReviewsPerDayChart buckets={buckets} counts={dailyCounts} />
        <GradeDistribution distribution={distribution} />
      </div>

      <div className="grid gap-4 mt-4 md:grid-cols-2">
        <CollectionMasteryList mastery={mastery} />
        <InsightsPanel insights={insights} />
      </div>
    </div>
  );
};

export default StatisticsPage;
