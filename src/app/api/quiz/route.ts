import { NextResponse } from "next/server";

// Open Trivia DB returns HTML-encoded strings. decodeURIComponent throws on a
// stray "%", so degrade to the entity-replaced raw string instead.
function decodeTriviaText(raw: string): string {
  const entityReplaced = raw
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, '&');
  try {
    return decodeURIComponent(entityReplaced);
  } catch {
    return entityReplaced;
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { amount = 5, category = "" } = body;

    // Open Trivia DB API URL
    let apiUrl = `https://opentdb.com/api.php?amount=${amount}&type=multiple`;
    if (category) {
      apiUrl += `&category=${category}`;
    }

    const response = await fetch(apiUrl);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch questions: ${response.statusText}`);
    }

    const data = await response.json();
    
    if (data.response_code !== 0) {
      throw new Error(`API returned response code ${data.response_code}`);
    }

    // Format the questions for the frontend
    const formattedQuestions = data.results.map((q: any) => {
      const question = decodeTriviaText(q.question);
      const correctAnswer = decodeTriviaText(q.correct_answer);
      const incorrectAnswers = q.incorrect_answers.map((a: string) => decodeTriviaText(a));

      // Mix options randomly
      const options = [...incorrectAnswers, correctAnswer].sort(() => Math.random() - 0.5);

      return {
        question,
        options,
        answer: correctAnswer,
        // Rendered as plain text now, so entities must be decoded here.
        category: decodeTriviaText(q.category),
        difficulty: q.difficulty,
      };
    });

    return NextResponse.json({
      questions: formattedQuestions
    }, { status: 200 });

  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    // Never fall through silently — always answer the client.
    return NextResponse.json(
      { error: "Unknown error" },
      { status: 500 }
    );
  }
}
