import {
  applyMove,
  availableMoves,
  bestMove,
  createBoard,
  getOutcome,
  getWinningLine,
  otherMark,
  type Board,
  type Mark,
} from "../ticTacToe";

/** Places a compact "XOX/O../..." style board literal into a Board. */
function boardFrom(rows: string[]): Board {
  const flat = rows.join("").split("");
  return flat.map((cell) => (cell === "." ? null : (cell as Mark)));
}

describe("board transitions", () => {
  it("creates an empty 3x3 board", () => {
    expect(createBoard()).toEqual([null, null, null, null, null, null, null, null, null]);
  });

  it("applies a move onto a new board without mutating the original", () => {
    const board = createBoard();
    const next = applyMove(board, 4, "X");

    expect(next[4]).toBe("X");
    expect(board[4]).toBeNull();
  });

  it("stacks moves from both players", () => {
    const board = applyMove(applyMove(createBoard(), 0, "X"), 8, "O");

    expect(board[0]).toBe("X");
    expect(board[8]).toBe("O");
    expect(availableMoves(board)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("rejects moves on taken cells", () => {
    const board = applyMove(createBoard(), 2, "O");

    expect(() => applyMove(board, 2, "X")).toThrow("cell 2 is already taken");
  });

  it("rejects out-of-range indices", () => {
    expect(() => applyMove(createBoard(), 9, "X")).toThrow(RangeError);
    expect(() => applyMove(createBoard(), -1, "X")).toThrow(RangeError);
  });
});

describe("winner detection", () => {
  it.each([
    ["top row", [0, 1, 2]],
    ["middle row", [3, 4, 5]],
    ["bottom row", [6, 7, 8]],
    ["left column", [0, 3, 6]],
    ["middle column", [1, 4, 7]],
    ["right column", [2, 5, 8]],
    ["main diagonal", [0, 4, 8]],
    ["anti diagonal", [2, 4, 6]],
  ])("detects X winning the %s", (_name, line) => {
    const board = boardFrom(["...", "...", "..."]).map((_, index) =>
      line.includes(index) ? "X" : null,
    ) as Board;

    expect(getWinningLine(board, "X")).toEqual(line);
    expect(getOutcome(board)).toEqual({ winner: "X", line, isDraw: false });
  });

  it("detects O winning a diagonal", () => {
    const board = boardFrom(["O.X", "XO.", ".XO"]);

    expect(getWinningLine(board, "O")).toEqual([0, 4, 8]);
    expect(getOutcome(board)?.winner).toBe("O");
  });

  it("does not declare a winner mid-game", () => {
    const board = boardFrom(["XOX", "O..", "..."]);

    expect(getWinningLine(board, "X")).toBeNull();
    expect(getOutcome(board)).toBeNull();
  });

  it("ignores two-in-a-rows", () => {
    const board = boardFrom(["XX.", "OO.", "..."]);

    expect(getWinningLine(board, "X")).toBeNull();
    expect(getWinningLine(board, "O")).toBeNull();
  });
});

describe("draw detection", () => {
  it("detects a full board with no winner as a draw", () => {
    const board = boardFrom(["XOX", "XOO", "OXX"]);

    expect(getOutcome(board)).toEqual({ winner: null, line: null, isDraw: true });
  });

  it("does not call an unfinished board a draw", () => {
    const board = boardFrom(["XOX", "XOO", "OX."]);

    expect(getOutcome(board)).toBeNull();
  });
});

describe("AI takes available wins", () => {
  it("completes a horizontal win", () => {
    const board = boardFrom(["OO.", "X.X", "..."]);

    expect(bestMove(board, "O")).toBe(2);
  });

  it("completes a vertical win", () => {
    // O owns cells 1 and 4 of the middle column; X's row threat cannot beat it.
    const board = boardFrom([".O.", "XOX", "..."]);

    expect(bestMove(board, "O")).toBe(7);
  });

  it("completes a diagonal win", () => {
    // X owns cells 4 and 8 of the main diagonal; O threatens nothing.
    const board = boardFrom([".O.", ".X.", "O.X"]);

    expect(bestMove(board, "X")).toBe(0);
  });
});

describe("AI never loses an unwinnable board", () => {
  /**
   * Exhaustive adversary search: the opponent plays every possible move while
   * the AI always replies with bestMove. Returns true when the AI can avoid
   * losing no matter what the opponent does.
   */
  function aiCanAvoidLoss(board: Board, ai: Mark, aiToMove: boolean): boolean {
    const outcome = getOutcome(board);
    if (outcome) return outcome.winner === null || outcome.winner === ai;

    if (aiToMove) {
      const move = bestMove(board, ai);
      return move >= 0 && aiCanAvoidLoss(applyMove(board, move, ai), ai, false);
    }

    const opponent = otherMark(ai);
    for (const move of availableMoves(board)) {
      if (!aiCanAvoidLoss(applyMove(board, move, opponent), ai, true)) return false;
    }
    return true;
  }

  it("avoids loss against every opponent opening when playing second", () => {
    for (const opening of availableMoves(createBoard())) {
      const board = applyMove(createBoard(), opening, "X");
      expect(aiCanAvoidLoss(board, "O", true)).toBe(true);
    }
  });

  it("avoids loss when playing first from the empty board", () => {
    expect(aiCanAvoidLoss(createBoard(), "X", true)).toBe(true);
  });

  it("blocks an opponent row threat instead of chasing its own line", () => {
    // X threatens 0-1-2; the only non-losing replies are 2 (block) and 0 (setup).
    const board = boardFrom(["XX.", "O..", "..."]);

    const move = bestMove(board, "O");
    expect([0, 2]).toContain(move);
  });

  it("blocks an immediate opponent row win", () => {
    // X on both top corners: leaving cell 1 open loses on the spot.
    const board = boardFrom(["X.X", "O..", "..."]);

    expect(bestMove(board, "O")).toBe(1);
  });

  it("returns -1 once the game is over", () => {
    const board = boardFrom(["XXX", "OO.", "..."]);

    expect(bestMove(board, "O")).toBe(-1);
  });
});
