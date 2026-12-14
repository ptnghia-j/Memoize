// Tests for the pure key-press helper used by the game world.
import { anyOfKeysPressed } from "../lib/utils";

const makeK = (isKeyDown: (key: string) => boolean) =>
  ({ isKeyDown }) as any;

describe("anyOfKeysPressed", () => {
  it("returns false for an empty key list", () => {
    const k = makeK(() => true);
    expect(anyOfKeysPressed(k, [])).toBe(false);
  });

  it("returns false when no key is down", () => {
    const k = makeK(() => false);
    expect(anyOfKeysPressed(k, ["w", "a", "s", "d"])).toBe(false);
  });

  it("returns true when one of the keys is down", () => {
    const k = makeK((key) => key === "s");
    expect(anyOfKeysPressed(k, ["w", "a", "s", "d"])).toBe(true);
  });

  it("returns true for a single key that is down", () => {
    const k = makeK(() => true);
    expect(anyOfKeysPressed(k, ["space"])).toBe(true);
  });
});
