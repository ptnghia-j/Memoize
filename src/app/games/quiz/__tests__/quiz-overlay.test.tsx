import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QuizOverlay } from "../quiz-overlay";
import { seedFetch } from "@/test-support/seed-fetch";

seedFetch();

type FetchBody = { questions: unknown[] };

function mockFetchSequence(bodies: FetchBody[]) {
  let call = 0;
  return jest.spyOn(global, "fetch").mockImplementation(async () => {
    const body = bodies[Math.min(call, bodies.length - 1)];
    call += 1;
    return {
      ok: true,
      status: 200,
      json: async () => body,
    } as Response;
  });
}

function mockFetchStatus(status: number) {
  return jest.spyOn(global, "fetch").mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => null,
  } as Response);
}

function question(text: string, options: string[], answer: string) {
  return {
    question: text,
    options,
    answer,
    category: "Your flashcards",
    difficulty: "flashcard",
  };
}

const TWO_QUESTIONS: FetchBody = {
  questions: [
    question("Capital of France?", ["Paris", "Lyon", "Marseille", "Nice"], "Paris"),
    question("Capital of Japan?", ["Tokyo", "Kyoto", "Osaka", "Sapporo"], "Tokyo"),
  ],
};

function pressKey(key: string) {
  window.dispatchEvent(new window.KeyboardEvent("keydown", { key }));
}

describe("QuizOverlay", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("renders nothing while closed", () => {
    mockFetchSequence([TWO_QUESTIONS]);
    render(<QuizOverlay open={false} onClose={() => {}} />);

    expect(screen.queryByText(/Capital of France/)).not.toBeInTheDocument();
  });

  it("loads questions from /api/quiz and shows the first question", async () => {
    const fetchMock = mockFetchSequence([TWO_QUESTIONS]);
    render(<QuizOverlay open onClose={() => {}} />);

    expect(await screen.findByText("Capital of France?")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/quiz",
      expect.objectContaining({ method: "POST" }),
    );
    expect(screen.getByText(/Question 1 of 2/)).toBeInTheDocument();
  });

  it("scores a correct answer clicked with the mouse and advances", async () => {
    const user = userEvent.setup();
    mockFetchSequence([TWO_QUESTIONS]);
    render(<QuizOverlay open onClose={() => {}} />);

    await screen.findByText("Capital of France?");
    await user.click(screen.getByRole("button", { name: /Paris/ }));

    expect(screen.getByText(/Correct!/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Continue/ }));

    expect(await screen.findByText("Capital of Japan?")).toBeInTheDocument();
    expect(screen.getByText(/Question 2 of 2/)).toBeInTheDocument();
  });

  it("supports keyboard play: digits answer, Enter continues, score accumulates", async () => {
    mockFetchSequence([TWO_QUESTIONS]);
    render(<QuizOverlay open onClose={() => {}} />);

    await screen.findByText("Capital of France?");

    pressKey("1"); // correct: Paris
    expect(await screen.findByText(/Correct!/)).toBeInTheDocument();
    pressKey("Enter"); // continue

    expect(await screen.findByText("Capital of Japan?")).toBeInTheDocument();
    expect(screen.getByText(/Score 1/)).toBeInTheDocument();

    pressKey("2"); // wrong: Kyoto
    expect(await screen.findByText(/Not quite/)).toBeInTheDocument();
    pressKey(" "); // continue via space

    expect(await screen.findByTestId("final-score")).toHaveTextContent("1 / 2");
  });

  it("locks the options while feedback is shown", async () => {
    const user = userEvent.setup();
    mockFetchSequence([TWO_QUESTIONS]);
    render(<QuizOverlay open onClose={() => {}} />);

    await screen.findByText("Capital of France?");
    await user.click(screen.getByRole("button", { name: /Paris/ }));

    expect(screen.getByRole("button", { name: /Lyon/ })).toBeDisabled();
    expect(screen.queryByTestId("final-score")).not.toBeInTheDocument();
  });

  it("shows the signed-out state on a 401", async () => {
    mockFetchStatus(401);
    render(<QuizOverlay open onClose={() => {}} />);

    expect(await screen.findByText("Sign in to quiz")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Sign In/ })).toHaveAttribute("href", "/");
  });

  it("shows the empty state when the API returns no questions", async () => {
    mockFetchSequence([{ questions: [] }]);
    render(<QuizOverlay open onClose={() => {}} />);

    expect(await screen.findByText("Not enough cards")).toBeInTheDocument();
  });

  it("shows an error with a working retry", async () => {
    const user = userEvent.setup();
    let failing = true;
    jest.spyOn(global, "fetch").mockImplementation(async () => {
      if (failing) {
        return { ok: false, status: 500, json: async () => null } as Response;
      }
      return { ok: true, status: 200, json: async () => TWO_QUESTIONS } as Response;
    });
    render(<QuizOverlay open onClose={() => {}} />);

    expect(await screen.findByText("Quiz failed to load")).toBeInTheDocument();
    failing = false;
    await user.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText("Capital of France?")).toBeInTheDocument();
  });

  it("returns to the world on Escape", async () => {
    const onClose = jest.fn();
    mockFetchSequence([TWO_QUESTIONS]);
    render(<QuizOverlay open onClose={onClose} />);

    await screen.findByText("Capital of France?");
    pressKey("Escape");

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("starts a fresh session on Play Again", async () => {
    const user = userEvent.setup();
    const fetchMock = mockFetchSequence([TWO_QUESTIONS]);
    render(<QuizOverlay open onClose={() => {}} />);

    await screen.findByText("Capital of France?");
    await user.click(screen.getByRole("button", { name: /Paris/ }));
    await user.click(screen.getByRole("button", { name: /Continue/ }));
    await screen.findByText("Capital of Japan?");
    await user.click(screen.getByRole("button", { name: /Tokyo/ }));
    await user.click(screen.getByRole("button", { name: /Continue/ }));

    expect(await screen.findByTestId("final-score")).toHaveTextContent("2 / 2");
    await user.click(screen.getByRole("button", { name: /Play Again/ }));

    expect(await screen.findByText("Capital of France?")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
