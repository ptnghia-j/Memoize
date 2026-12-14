-- OD-1 Deliverable 2: SM-2 study loop.
-- Adds spaced-repetition state to Flashcard and a ReviewRecord history table.
-- Additive only: existing rows get SM-2 defaults (ease 2.5, interval 0, no due date = new card).

ALTER TABLE "Flashcard" ADD COLUMN "easeFactor" DOUBLE PRECISION NOT NULL DEFAULT 2.5;
ALTER TABLE "Flashcard" ADD COLUMN "intervalDays" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Flashcard" ADD COLUMN "repetitions" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Flashcard" ADD COLUMN "dueAt" TIMESTAMP(3);
ALTER TABLE "Flashcard" ADD COLUMN "lastReviewedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "ReviewRecord" (
    "id" TEXT NOT NULL,
    "flashcardId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "grade" INTEGER NOT NULL,
    "reviewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReviewRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ReviewRecord_flashcardId_idx" ON "ReviewRecord"("flashcardId");

-- CreateIndex
CREATE INDEX "ReviewRecord_userId_idx" ON "ReviewRecord"("userId");

-- AddForeignKey
ALTER TABLE "ReviewRecord" ADD CONSTRAINT "ReviewRecord_flashcardId_fkey" FOREIGN KEY ("flashcardId") REFERENCES "Flashcard"("id") ON DELETE CASCADE ON UPDATE CASCADE;
