"use client";

import axios from "axios";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { GRADES } from "@/lib/srs";
import { Play, RotateCcw } from "lucide-react";

interface ReviewFlashcard {
  id: string;
  front: string;
  back: string;
}

interface GradeResponse {
  dueAt: string;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
}

type Phase = "running" | "done";

const GRADE_BUTTONS = [
  { grade: GRADES.again, label: "Again", variant: "destructive" as const },
  { grade: GRADES.hard, label: "Hard", variant: "outline" as const },
  { grade: GRADES.good, label: "Good", variant: "secondary" as const },
  { grade: GRADES.easy, label: "Easy", variant: "default" as const },
];

const DAY_MS = 24 * 60 * 60 * 1000;

export const ReviewSession = ({
  collectionId,
  collectionTitle,
  flashcards,
}: {
  collectionId: string;
  collectionTitle: string;
  flashcards: ReviewFlashcard[];
}) => {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("running");
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [gradeCounts, setGradeCounts] = useState<number[]>([0, 0, 0, 0]);
  // Earliest future due date reported by the review API, for the "come back" line.
  const [nextDueAt, setNextDueAt] = useState<Date | null>(null);

  const isEmptyQueue = flashcards.length === 0;
  const isSessionDone = phase === "done" && !isEmptyQueue;

  const submitGrade = useCallback(
    async (grade: number) => {
      if (isSubmitting) return;
      const flashcard = flashcards[index];
      setIsSubmitting(true);
      try {
        const response = await axios.post<GradeResponse>(
          `/api/collections/${collectionId}/flashcards/${flashcard.id}/review`,
          { grade }
        );
        setGradeCounts((counts) =>
          counts.map((count, i) => (i === grade ? count + 1 : count))
        );
        const dueAt = new Date(response.data.dueAt);
        if (dueAt.getTime() > Date.now()) {
          setNextDueAt((current) =>
            current === null || dueAt.getTime() < current.getTime() ? dueAt : current
          );
        }
        if (index + 1 >= flashcards.length) {
          setPhase("done");
        } else {
          setIndex((current) => current + 1);
          setFlipped(false);
        }
      } catch {
        // The transactional write left the card untouched; stay on it to retry.
        toast.error("Something went wrong. Your progress on this card is unchanged.");
      } finally {
        setIsSubmitting(false);
      }
    },
    [collectionId, flashcards, index, isSubmitting]
  );

  // Space flips the current card (and grades nothing by accident).
  useEffect(() => {
    if (isEmptyQueue || isSessionDone) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        event.preventDefault();
        setFlipped((current) => !current);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isEmptyQueue, isSessionDone]);

  // Empty queue: explain why, offer the study-all-now reset.
  if (isEmptyQueue) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-sm text-muted-foreground">
          Nothing in “{collectionTitle}” is due right now.
        </p>
        <Button
          onClick={async () => {
            try {
              await axios.post(`/api/collections/${collectionId}/review/reset`, {});
              toast.success("Collection reset — all cards are ready to study");
              router.refresh();
            } catch {
              toast.error("Something went wrong");
            }
          }}
        >
          <RotateCcw className="h-4 w-4 mr-2" />
          Study all now
        </Button>
      </div>
    );
  }

  if (isSessionDone) {
    const comeBack = nextDueAt ?? new Date(Date.now() + DAY_MS);
    return (
      <Card className="max-w-xl mx-auto text-center">
        <CardContent className="pt-6 space-y-2">
          <p className="text-2xl font-bold">Session complete 🎉</p>
          <p className="text-sm text-muted-foreground">
            You reviewed {flashcards.length} card{flashcards.length === 1 ? "" : "s"} in
            “{collectionTitle}”.
          </p>
          <div className="flex justify-center gap-4 pt-2 text-sm">
            {GRADE_BUTTONS.map((button, i) => (
              <span key={button.grade}>
                {button.label}: <span className="font-bold">{gradeCounts[i]}</span>
              </span>
            ))}
          </div>
          <p className="text-sm text-muted-foreground pt-2">
            Come back on{" "}
            {comeBack.toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
            {" "}for your next session.
          </p>
          <Button className="mt-2" onClick={() => router.refresh()} variant="outline">
            Back to collection
          </Button>
        </CardContent>
      </Card>
    );
  }

  const flashcard = flashcards[index];

  return (
    <div className="flex flex-col items-center gap-6">
      <p className="text-sm text-muted-foreground">
        Card {index + 1} of {flashcards.length}
      </p>

      {/* Flip-card: 3D rotateY in globals.css; reduced motion falls back to a fade. */}
      <div
        className="flashcard-scene w-full max-w-xl cursor-pointer select-none"
        onClick={() => setFlipped((current) => !current)}
        role="button"
        aria-label={flipped ? "Show question" : "Show answer"}
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.code === "Space" || event.code === "Enter") {
            event.preventDefault();
            setFlipped((current) => !current);
          }
        }}
      >
        <div className={`flashcard-inner ${flipped ? "flashcard-flipped" : ""}`}>
          <Card className="flashcard-face flashcard-face-front">
            <CardContent className="flex min-h-[220px] items-center justify-center p-6 text-center">
              <p className="text-lg font-medium">{flashcard.front}</p>
            </CardContent>
          </Card>
          <Card className="flashcard-face flashcard-face-back">
            <CardContent className="flex min-h-[220px] items-center justify-center p-6 text-center">
              <p className="text-lg">{flashcard.back}</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {flipped ? (
        <div className="flex flex-wrap justify-center gap-2">
          {GRADE_BUTTONS.map((button) => (
            <Button
              key={button.grade}
              disabled={isSubmitting}
              onClick={() => submitGrade(button.grade)}
              variant={button.variant}
            >
              {button.label}
            </Button>
          ))}
        </div>
      ) : (
        <Button onClick={() => setFlipped(true)} variant="secondary">
          <Play className="h-4 w-4 mr-2" />
          Flip card (Space)
        </Button>
      )}
    </div>
  );
};
