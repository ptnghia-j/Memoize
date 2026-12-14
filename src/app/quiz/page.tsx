import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/nextauth";
import { prisma } from "@/lib/db";
import { QuizClient } from "./_components/quiz-client";

export const metadata = {
  title: "Quiz | Memoize",
};

// The quiz runs on the signed-in user's own flashcards, so the picker is
// seeded server-side with their collections (owner-scoped, newest first).
const QuizPage = async () => {
  const session = await getAuthSession();
  if (!session?.user) {
    return redirect("/");
  }

  const collections = await prisma.collection.findMany({
    where: { userId: session.user.id },
    select: {
      id: true,
      title: true,
      _count: { select: { flashcards: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return <QuizClient collections={collections} />;
};

export default QuizPage;
