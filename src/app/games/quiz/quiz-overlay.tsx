"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { fetchQuizQuestions, QuizApiError } from "./quiz-api";
import { answerCurrentQuestion, createQuizSession, currentQuestion, type QuizSessionState } from "./quiz-session";

interface QuizOverlayProps {
  open: boolean;
  onClose: () => void;
}

// Phases after the questions request settles: "signedOut" for a 401,
// "empty" when the player's cards cannot fill a quiz, "running" otherwise.
type LoadPhase = "loading" | "signedOut" | "empty" | "running" | "error";

// While an answer is revealed the options lock and a Continue step shows the
// per-question result before the session advances.
interface Revealed {
  optionIndex: number;
  isCorrect: boolean;
}

export function QuizOverlay({ open, onClose }: QuizOverlayProps) {
  const [phase, setPhase] = useState<LoadPhase>("loading");
  const [session, setSession] = useState<QuizSessionState | null>(null);
  const [revealed, setRevealed] = useState<Revealed | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadQuiz = useCallback(async () => {
    try {
      const questions = await fetchQuizQuestions();
      setPhase(questions.length === 0 ? "empty" : "running");
      setSession(questions.length === 0 ? null : createQuizSession(questions));
    } catch (error) {
      setSession(null);
      if (error instanceof QuizApiError && error.status === 401) {
        setPhase("signedOut");
      } else {
        setPhase("error");
        setLoadError("Failed to load the quiz. Please try again.");
      }
    }
  }, []);

  // Retry / Play Again reset the visible state up front; the mount effect
  // below starts from the initial "loading" phase instead.
  const reloadQuiz = useCallback(() => {
    setPhase("loading");
    setLoadError(null);
    setRevealed(null);
    void loadQuiz();
  }, [loadQuiz]);

  useEffect(() => {
    if (open) {
      // The quiz opens from a Kaplay collision, outside React's event system,
      // so this effect owns the request. Every setState in loadQuiz runs after
      // the await — no synchronous cascading render.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void loadQuiz();
    }
  }, [open, loadQuiz]);

  const selectOption = useCallback(
    (optionIndex: number) => {
      if (!session || revealed || session.status !== "active") return;
      const question = currentQuestion(session);
      setRevealed({
        optionIndex,
        isCorrect: question.options[optionIndex] === question.answer,
      });
    },
    [session, revealed],
  );

  const continueToNext = useCallback(() => {
    if (!session || !revealed) return;
    const result = answerCurrentQuestion(session, revealed.optionIndex);
    setSession(result.state);
    setRevealed(null);
  }, [session, revealed]);

  useEffect(() => {
    if (!open) return;

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (revealed) {
        if (event.key === "Enter" || event.key === " ") continueToNext();
        return;
      }
      const digit = Number(event.key);
      if (digit >= 1 && digit <= 4) selectOption(digit - 1);
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, revealed, selectOption, continueToNext, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
      {phase === "loading" && (
        <Card className="w-full max-w-2xl">
          <CardContent className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" /> Loading your quiz…
          </CardContent>
        </Card>
      )}

      {phase === "signedOut" && (
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CardTitle className="text-2xl font-bold">Sign in to quiz</CardTitle>
            <CardDescription>
              The quiz portal draws questions from your own flashcards. Sign in
              to open it.
            </CardDescription>
          </CardHeader>
          <CardFooter className="flex justify-between">
            <Button variant="outline" onClick={onClose}>
              Back to the World
            </Button>
            <Button asChild>
              <Link href="/">Sign In</Link>
            </Button>
          </CardFooter>
        </Card>
      )}

      {phase === "error" && (
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CardTitle className="text-2xl font-bold">Quiz failed to load</CardTitle>
            <CardDescription>{loadError}</CardDescription>
          </CardHeader>
          <CardFooter className="flex justify-between">
            <Button variant="outline" onClick={onClose}>
              Back to the World
            </Button>
            <Button onClick={reloadQuiz}>Retry</Button>
          </CardFooter>
        </Card>
      )}

      {phase === "empty" && (
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CardTitle className="text-2xl font-bold">Not enough cards</CardTitle>
            <CardDescription>
              A multiple-choice quiz needs at least 4 cards with different
              answers across your collections. Add more flashcards and step
              back into the portal.
            </CardDescription>
          </CardHeader>
          <CardFooter className="flex justify-between">
            <Button variant="outline" onClick={onClose}>
              Back to the World
            </Button>
            <Button asChild>
              <Link href="/dashboard">Go to Dashboard</Link>
            </Button>
          </CardFooter>
        </Card>
      )}

      {phase === "running" && session && session.status === "complete" && (
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CardTitle className="text-3xl font-bold">Quiz Completed!</CardTitle>
            <CardDescription>Here&apos;s how you did</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-6xl font-bold text-primary mb-4" data-testid="final-score">
              {session.score} / {session.questions.length}
            </div>
          </CardContent>
          <CardFooter className="flex justify-between">
            <Button variant="outline" onClick={onClose}>
              Back to the World
            </Button>
            <Button onClick={reloadQuiz}>Play Again</Button>
          </CardFooter>
        </Card>
      )}

      {phase === "running" && session && session.status === "active" && (
        <QuizQuestionCard
          session={session}
          revealed={revealed}
          onSelect={selectOption}
          onContinue={continueToNext}
        />
      )}
    </div>
  );
}

interface QuizQuestionCardProps {
  session: QuizSessionState;
  revealed: Revealed | null;
  onSelect: (optionIndex: number) => void;
  onContinue: () => void;
}

const OPTION_KEYS = ["1", "2", "3", "4"];

function QuizQuestionCard({ session, revealed, onSelect, onContinue }: QuizQuestionCardProps) {
  const question = currentQuestion(session);

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            {question.category} • {question.difficulty}
          </span>
          <span className="text-sm font-medium">
            Question {session.currentIndex + 1} of {session.questions.length} • Score {session.score}
          </span>
        </div>
        <CardTitle className="text-2xl mt-4 leading-relaxed">{question.question}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 mt-6">
        {question.options.map((option, index) => {
          const isSelected = revealed?.optionIndex === index;
          const isAnswer = option === question.answer;
          const showCorrect = revealed !== null && isAnswer;
          const showIncorrect = isSelected && !isAnswer;

          let buttonClass = "justify-start text-left h-auto py-4 px-6 text-lg";
          if (showCorrect) {
            buttonClass += " bg-green-500/20 text-green-700 border-green-500 hover:bg-green-500/30";
          } else if (showIncorrect) {
            buttonClass += " bg-red-500/20 text-red-700 border-red-500 hover:bg-red-500/30";
          } else if (revealed !== null) {
            buttonClass += " opacity-50 cursor-not-allowed";
          }

          return (
            <Button
              key={index}
              variant="outline"
              className={buttonClass}
              disabled={revealed !== null}
              onClick={() => onSelect(index)}
            >
              <span className="mr-3 text-sm font-bold text-muted-foreground">
                {OPTION_KEYS[index]}
              </span>
              <span>{option}</span>
            </Button>
          );
        })}
      </CardContent>
      <CardFooter className="flex justify-between items-center">
        <span className="text-xs text-muted-foreground">
          Press 1–4 or click an answer
        </span>
        {revealed !== null && (
          <Button onClick={onContinue}>
            {revealed.isCorrect ? "Correct! " : "Not quite. "}
            Continue
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
