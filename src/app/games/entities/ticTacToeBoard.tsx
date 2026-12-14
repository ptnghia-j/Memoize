import { GameObj, KAPLAYCtx, Vec2 } from "kaplay";

/**
 * The in-world tic-tac-toe board. A static body the player collides with to
 * start a session; the k.state machine guards against re-triggering while the
 * game scene is already open.
 */
export function generateTicTacToeBoardComponents(k: KAPLAYCtx, pos: Vec2, width: number, height: number) {
  return [
    k.pos(pos),
    k.rect(width, height),
    k.color(146, 98, 58),
    k.outline(2, k.rgb(62, 39, 20)),
    k.area(),
    k.body({ isStatic: true }),
    k.opacity(),
    k.state("idle", ["idle", "playing"]),
    "tictactoe",
  ];
}

/** The label lives on a child object: text and rect both define "width", so
 * they cannot share a game object. */
export function attachTicTacToeBoardLabel(k: KAPLAYCtx, board: GameObj) {
  board.add([
    k.text("Tic-Tac-Toe", { size: 8 }),
    k.color(255, 255, 255),
    k.anchor("center"),
    k.pos(board.width / 2, board.height / 2),
  ]);
}
