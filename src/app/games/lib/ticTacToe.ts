/**
 * Pure tic-tac-toe game logic: board transitions, winner/draw detection and a
 * minimax AI. No Kaplay, DOM or I/O here so the whole module is unit-testable.
 */

export type Mark = "X" | "O";
export type Cell = Mark | null;
export type Board = readonly Cell[];
export type WinLine = readonly [number, number, number];

export interface GameOutcome {
  readonly winner: Mark | null;
  readonly line: WinLine | null;
  readonly isDraw: boolean;
}

const WIN_LINES: readonly WinLine[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function otherMark(mark: Mark): Mark {
  return mark === "X" ? "O" : "X";
}

export function createBoard(): Board {
  return Array<Cell>(9).fill(null);
}

export function applyMove(board: Board, index: number, mark: Mark): Board {
  if (!Number.isInteger(index) || index < 0 || index > 8) {
    throw new RangeError(`cell index out of range: ${index}`);
  }
  if (board[index] !== null) {
    throw new Error(`cell ${index} is already taken`);
  }

  const next = board.slice() as Cell[];
  next[index] = mark;
  return next;
}

export function availableMoves(board: Board): number[] {
  const moves: number[] = [];
  for (let index = 0; index < board.length; index++) {
    if (board[index] === null) moves.push(index);
  }
  return moves;
}

export function getWinningLine(board: Board, mark: Mark): WinLine | null {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] === mark && board[b] === mark && board[c] === mark) {
      return [a, b, c];
    }
  }
  return null;
}

/** Returns the game outcome once the game is over, or null while in progress. */
export function getOutcome(board: Board): GameOutcome | null {
  for (const mark of ["X", "O"] as const) {
    const line = getWinningLine(board, mark);
    if (line) return { winner: mark, line, isDraw: false };
  }
  if (availableMoves(board).length === 0) {
    return { winner: null, line: null, isDraw: true };
  }
  return null;
}

/**
 * Minimax score of a terminal board from `maxMark`'s perspective. Faster wins
 * and slower losses score higher so the AI prefers the direct line.
 */
function terminalScore(board: Board, depth: number, maxMark: Mark): number | null {
  const outcome = getOutcome(board);
  if (!outcome) return null;
  if (outcome.isDraw) return 0;
  return outcome.winner === maxMark ? 10 - depth : depth - 10;
}

function minimax(board: Board, depth: number, current: Mark, maxMark: Mark): number {
  const terminal = terminalScore(board, depth, maxMark);
  if (terminal !== null) return terminal;

  const maximizing = current === maxMark;
  let best = maximizing ? -Infinity : Infinity;
  for (const move of availableMoves(board)) {
    const score = minimax(applyMove(board, move, current), depth + 1, otherMark(current), maxMark);
    best = maximizing ? Math.max(best, score) : Math.min(best, score);
  }
  return best;
}

/**
 * Index of the optimal cell for `mark`, or -1 when the game is already over.
 * Full-board minimax: the AI takes available wins, blocks losses and never
 * loses a position that is not already lost against perfect play.
 */
export function bestMove(board: Board, mark: Mark): number {
  if (getOutcome(board)) return -1;

  let bestIndex = -1;
  let bestScore = -Infinity;
  for (const move of availableMoves(board)) {
    const score = minimax(applyMove(board, move, mark), 1, otherMark(mark), mark);
    if (score > bestScore) {
      bestScore = score;
      bestIndex = move;
    }
  }
  return bestIndex;
}
