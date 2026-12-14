"use client";

import { useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { ArrowLeft, BookOpenCheck, Loader2, Play } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Question {
  question: string;
  options: string[];
  answer: string;
  category: string;
  difficulty: string;
}

interface QuizCollection {
  id: string;
  title: string;
  _count: { flashcards: number };
}

type Phase = "picking" | "running" | "done";

const ALL_COLLECTIONS = "all";

export const QuizClient = ({ collections }: { collections: QuizCollection[] }) => {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("picking");
  const [selectedCollection, setSelectedCollection] = useState<string>(ALL_COLLECTIONS);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startQuiz = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await axios.post<{ questions: Question[] }>("/api/quiz", {
        ...(selectedCollection === ALL_COLLECTIONS
          ? {}
          : { collectionId: selectedCollection }),
      });
      setQuestions(res.data.questions);
      setCurrentQuestionIndex(0);
      setSelectedAnswer(null);
      setScore(0);
      setPhase("running");
    } catch {
      setError("Failed to load quiz. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectAnswer = (option: string) => {
    if (selectedAnswer !== null) return; // Lock the answer once chosen.
    setSelectedAnswer(option);

    if (option === questions[currentQuestionIndex].answer) {
      setScore((prev) => prev + 1);
    }

    setTimeout(() => {
      if (currentQuestionIndex < questions.length - 1) {
        setCurrentQuestionIndex((prev) => prev + 1);
        setSelectedAnswer(null);
      } else {
        setPhase("done");
      }
    }, 1500); // Show the result before advancing.
  };

  if (phase === "picking") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-muted/20">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-2xl font-bold flex items-center gap-2">
              <BookOpenCheck className="w-6 h-6" /> Create Quiz
            </CardTitle>
            <CardDescription>
              Test your memory with information from your flashcards.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {collections.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                You have no collections yet. Create one from the Collections page
                to start quizzing.
              </p>
            ) : (
              <Select value={selectedCollection} onValueChange={setSelectedCollection}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a collection" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_COLLECTIONS}>
                    All collections ({collections.length})
                  </SelectItem>
                  {collections.map((collection) => (
                    <SelectItem key={collection.id} value={collection.id}>
                      {collection.title} ({collection._count.flashcards} cards)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {error && <p className="text-sm text-destructive">{error}</p>}
          </CardContent>
          <CardFooter>
            <Button
              className="w-full"
              disabled={collections.length === 0 || isLoading}
              onClick={startQuiz}
            >
              {isLoading ? (
                <Loader2 className="mr-2 w-4 h-4 animate-spin" />
              ) : (
                <Play className="mr-2 w-4 h-4" />
              )}
              Start Quiz
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  if (phase === "done") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-muted/20">
        <Card className="max-w-md w-full text-center">
          <CardHeader>
            <CardTitle className="text-3xl font-bold">Quiz Completed!</CardTitle>
            <CardDescription>Here&apos;s how you did</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-6xl font-bold text-primary mb-4">
              {score} / {questions.length}
            </div>
          </CardContent>
          <CardFooter className="flex justify-between">
            <Button variant="outline" onClick={() => router.push("/dashboard")}>
              <ArrowLeft className="mr-2 w-4 h-4" /> Back to Dashboard
            </Button>
            <Button onClick={() => setPhase("picking")}>Play Again</Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-muted/20">
        <Card className="max-w-md w-full text-center">
          <CardHeader>
            <CardTitle className="text-2xl font-bold">Not enough cards</CardTitle>
            <CardDescription>
              A multiple-choice quiz needs at least 4 cards with different
              answers in the selected collection. Add more cards and try again.
            </CardDescription>
          </CardHeader>
          <CardFooter className="flex justify-between">
            <Button variant="outline" onClick={() => router.push("/dashboard")}>
              <ArrowLeft className="mr-2 w-4 h-4" /> Back to Dashboard
            </Button>
            <Button onClick={() => setPhase("picking")}>Pick Another</Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-muted/20">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {currentQuestion.category} • {currentQuestion.difficulty}
            </span>
            <span className="text-sm font-medium">
              Question {currentQuestionIndex + 1} of {questions.length}
            </span>
          </div>
          <CardTitle className="text-2xl mt-4 leading-relaxed">
            {currentQuestion.question}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 mt-6">
          {currentQuestion.options.map((option, index) => {
            const isSelected = selectedAnswer === option;
            const isCorrect = option === currentQuestion.answer;
            const showCorrect = selectedAnswer !== null && isCorrect;
            const showIncorrect = isSelected && !isCorrect;

            let buttonVariant: "default" | "outline" | "secondary" | "destructive" | "ghost" | "link" = "outline";
            let buttonClass = "justify-start text-left h-auto py-4 px-6 text-lg";

            if (showCorrect) {
              buttonClass += " bg-green-500/20 text-green-700 border-green-500 hover:bg-green-500/30";
            } else if (showIncorrect) {
              buttonClass += " bg-red-500/20 text-red-700 border-red-500 hover:bg-red-500/30";
            } else if (selectedAnswer !== null) {
              buttonClass += " opacity-50 cursor-not-allowed";
            }

            return (
              <Button
                key={index}
                variant={buttonVariant}
                className={buttonClass}
                disabled={selectedAnswer !== null}
                onClick={() => handleSelectAnswer(option)}
              >
                <span>{option}</span>
              </Button>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
};
