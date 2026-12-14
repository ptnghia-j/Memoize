import type { GameObj, KAPLAYCtx } from "kaplay";
import { colorizeBackground } from "../lib/utils";
import {
  applyMove,
  bestMove,
  createBoard,
  getOutcome,
  type Board,
  type GameOutcome,
  type Mark,
} from "../lib/ticTacToe";

const PLAYER_MARK: Mark = "X";
const AI_MARK: Mark = "O";
const CELL_SIZE = 72;
const CELL_GAP = 8;
const GRID_SIZE = CELL_SIZE * 3 + CELL_GAP * 2;
const AI_THINK_SECONDS = 0.4;

export async function ticTacToe(k: KAPLAYCtx) {
  colorizeBackground({ k, r: 34, g: 32, b: 52 });
  // the world's per-frame light() polygons can land in this scene when the
  // switch happens mid-update; drop them so the board is readable
  k.destroyAll("light");
  k.camScale(k.vec2(1, 1));
  k.camPos(k.vec2(k.width() / 2, k.height() / 2));

  const origin = k.vec2(k.width() / 2 - GRID_SIZE / 2, k.height() / 2 - GRID_SIZE / 2 - 20);

  let board = createBoard();
  let roundOver = false;
  let inputLocked = false;
  let cursorIndex = 0;

  k.add([
    k.text("Tic-Tac-Toe", { size: 32 }),
    k.pos(k.width() / 2, origin.y - 56),
    k.anchor("center"),
    k.color(255, 255, 255),
  ]);
  k.add([
    k.text("You are X. Click a cell, or steer with arrows and press SPACE.", { size: 11 }),
    k.pos(k.width() / 2, origin.y - 28),
    k.anchor("center"),
    k.color(190, 190, 210),
  ]);

  const status = k.add([
    k.text("Your move", { size: 22 }),
    k.pos(k.width() / 2, origin.y + GRID_SIZE + 34),
    k.anchor("center"),
    k.color(255, 255, 255),
  ]);
  const helpText = k.add([
    k.text("ESC returns to the world", { size: 11 }),
    k.pos(k.width() / 2, origin.y + GRID_SIZE + 62),
    k.anchor("center"),
    k.color(190, 190, 210),
  ]);

  const cellCenter = (index: number) => {
    const cell = cells[index];
    return cell.pos.add(k.vec2(CELL_SIZE / 2, CELL_SIZE / 2));
  };

  const cells: GameObj[] = [];
  const marks: (GameObj | null)[] = Array(9).fill(null);

  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const index = row * 3 + col;
      const cell = k.add([
        k.rect(CELL_SIZE, CELL_SIZE),
        k.color(40, 44, 60),
        k.outline(2, k.rgb(230, 230, 240)),
        k.pos(origin.x + col * (CELL_SIZE + CELL_GAP), origin.y + row * (CELL_SIZE + CELL_GAP)),
        k.area(),
        "cell",
      ]);
      cell.onClick(() => {
        cursorIndex = index;
        moveCursorTo(index);
        tryMove(index);
      });
      cells.push(cell);
    }
  }

  const cursor = k.add([
    k.rect(CELL_SIZE - 10, CELL_SIZE - 10),
    k.opacity(0),
    k.outline(3, k.rgb(255, 220, 60)),
    k.pos(cells[0].pos.add(k.vec2(5, 5))),
  ]);

  function moveCursorTo(index: number) {
    cursorIndex = index;
    cursor.pos = cells[index].pos.add(k.vec2(5, 5));
  }

  function setMark(index: number, mark: Mark) {
    marks[index]?.destroy();
    const [x, y] = [cellCenter(index).x, cellCenter(index).y];
    marks[index] = k.add([
      k.text(mark, { size: 44 }),
      k.pos(x, y),
      k.anchor("center"),
      k.color(mark === PLAYER_MARK ? 255 : 120, 80, mark === PLAYER_MARK ? 90 : 220),
    ]);
  }

  function finishRound(outcome: GameOutcome) {
    roundOver = true;
    if (outcome.isDraw) {
      status.text = "It's a draw!";
    } else {
      status.text = outcome.winner === PLAYER_MARK ? "You win!" : "AI wins!";
      for (const index of outcome.line ?? []) {
        cells[index].color = k.rgb(outcome.winner === PLAYER_MARK ? 70 : 200, 60, 60);
      }
    }
    helpText.text = "Press R to play again · Press ESC to return to the world";
  }

  function restartRound() {
    board = createBoard();
    marks.forEach((mark) => mark?.destroy());
    marks.fill(null);
    cells.forEach((cell) => cell.color = k.rgb(40, 44, 60));
    roundOver = false;
    inputLocked = false;
    status.text = "Your move";
    helpText.text = "ESC returns to the world";
  }

  function tryMove(index: number) {
    if (roundOver || inputLocked || board[index] !== null) return;

    board = applyMove(board, index, PLAYER_MARK);
    setMark(index, PLAYER_MARK);

    const playerOutcome = getOutcome(board);
    if (playerOutcome) {
      finishRound(playerOutcome);
      return;
    }

    inputLocked = true;
    status.text = "AI is thinking...";
    k.wait(AI_THINK_SECONDS, () => {
      const aiMove = bestMove(board, AI_MARK);
      if (aiMove >= 0) {
        board = applyMove(board, aiMove, AI_MARK);
        setMark(aiMove, AI_MARK);
      }
      inputLocked = false;

      const aiOutcome = getOutcome(board);
      if (aiOutcome) {
        finishRound(aiOutcome);
        return;
      }
      status.text = "Your move";
    });
  }

  k.onKeyPress("escape", () => k.go("world"));
  k.onKeyPress("r", () => {
    if (roundOver) restartRound();
  });
  k.onKeyPress("space", () => {
    if (roundOver) k.go("world");
    else tryMove(cursorIndex);
  });
  k.onKeyPress("enter", () => {
    if (!roundOver) tryMove(cursorIndex);
  });

  k.onKeyPress("left", () => moveCursorTo(Math.max(0, cursorIndex - 1)));
  k.onKeyPress("right", () => moveCursorTo(Math.min(8, cursorIndex + 1)));
  k.onKeyPress("up", () => moveCursorTo(Math.max(0, cursorIndex - 3)));
  k.onKeyPress("down", () => moveCursorTo(Math.min(8, cursorIndex + 3)));
}
