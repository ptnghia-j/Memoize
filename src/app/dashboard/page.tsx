import React from 'react'
import { getAuthSession } from '@/lib/nextauth'
import { redirect } from 'next/navigation'
import CreateFlashCard from './_components/CreateFlashCard'
import HistoryCard from './_components/HistoryCard'
import DueTodayCard from './_components/DueTodayCard'
import TrendingTopics from './_components/TrendingTopics'
import RecentActivities from './_components/RecentActivities'
import CreateQuiz from './_components/CreateQuiz'
import GameWorld from './_components/GameWorld'
import { prisma } from '@/lib/db'

type Props = {}

export const metadata = {
  title: 'Dashboard | Memoize',

}

// Shell chrome (navbar, sidebar, 3D content panel) lives in the root layout's
// AppShell — this page renders only its grid content.
const page = async (props: Props) => {
  const session = await getAuthSession()
  if (!session?.user) {
    return redirect('/')
  }

  // Fetch collections for this user
  const collections = await prisma.collection.findMany({
    where: {
      userId: session.user.id,
    },
    include: {
      _count: {
        select: { flashcards: true },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  })

  // Prepare data for HistoryCard
  const totalCollections = collections.length

  // Due today: everything the review queue would serve — never-studied cards
  // (null dueAt) plus anything scheduled for now or earlier.
  const endOfToday = new Date()
  endOfToday.setHours(23, 59, 59, 999)
  const dueWhere = {
    collection: { userId: session.user.id },
    OR: [{ dueAt: null }, { dueAt: { lte: endOfToday } }],
  }
  const [dueCount, earliestDue] = await Promise.all([
    prisma.flashcard.count({ where: dueWhere }),
    // Earliest-due card drives the “start here” link into the review session.
    prisma.flashcard.findFirst({
      where: dueWhere,
      orderBy: { dueAt: { sort: 'asc', nulls: 'first' } },
      select: { collection: { select: { id: true, title: true } } },
    }),
  ])

  // Prepare data for RecentActivities (top 5)
  const recentCollections = collections.slice(0, 5)

  // Prepare data for WordCloud from collection titles
  // We'll extract words, filter out common stop words, and count frequencies
  const stopWords = new Set(['the', 'and', 'a', 'to', 'of', 'in', 'i', 'is', 'that', 'it', 'on', 'you', 'this', 'for', 'but', 'with', 'are', 'have', 'be', 'at', 'or', 'as', 'was', 'so', 'if', 'out', 'not'])
  
  const wordFrequencies: Record<string, number> = {}
  collections.forEach(collection => {
    // Split by non-word characters
    const words = collection.title.toLowerCase().split(/\W+/)
    words.forEach(word => {
      if (word && word.length > 2 && !stopWords.has(word)) {
        wordFrequencies[word] = (wordFrequencies[word] || 0) + 1
      }
    })
  })

  const formattedTopics = Object.entries(wordFrequencies)
    .map(([text, value]) => ({ text, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 20) // Top 20 words

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex items center">
        <h2 className="mr-2 text-3xl font-bold tracking-tighter">Dashboard</h2>
      </div>

      <div className="grid gap-4 mt-4 md:grid-cols-2">
        <CreateFlashCard />
        <DueTodayCard
          dueCount={dueCount}
          earliestCollection={earliestDue?.collection ?? null}
        />
        <HistoryCard totalCollections={totalCollections} />
      </div>

      <div className="grid gap-4 mt-4 md:grid-cols-2">
        <CreateQuiz />
        <GameWorld />
      </div>

      <div className="grid gap-4 mt-4 md:grid-cols-2 lg:grid-cols-7">
        <TrendingTopics formattedTopics={formattedTopics} />
        <RecentActivities recentCollections={recentCollections} />
      </div>
    </div>
  )
}

export default page
