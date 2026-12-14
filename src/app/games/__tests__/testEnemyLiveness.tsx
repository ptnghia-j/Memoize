// A destroyed Kaplay game object loses its id; calling isColliding() or
// enterState() on it throws "requires the object to have an id". The enemy AI
// awaits k.wait() before touching the enemy again, and those waits are not
// cancelled when the object is destroyed — so the awaited continuation must
// check liveness first. These tests pin that guard.

import { isEnemyAlive } from "../entities/enemy";

describe("isEnemyAlive", () => {
  it("returns true for a live enemy (exists() is true)", () => {
    const enemy = { exists: () => true };
    expect(isEnemyAlive(enemy)).toBe(true);
  });

  it("returns false for a destroyed enemy (exists() is false)", () => {
    const enemy = { exists: () => false };
    expect(isEnemyAlive(enemy)).toBe(false);
  });

  it("returns false for a detached object without an exists method", () => {
    expect(isEnemyAlive({})).toBe(false);
  });

  it("lets the post-await guard skip isColliding on a destroyed enemy", () => {
    // Simulates the crash path: k.wait() resolves after the enemy was
    // destroyed, and the callback touches isColliding(). With the guard the
    // touch never happens.
    const enemy = {
      exists: () => false,
      isColliding: () => { throw new Error("isColliding() requires the object to have an id"); },
      enterState: jest.fn(),
    };

    const enemyAIContinuation = (enemyMock: any) => {
      if (!isEnemyAlive(enemyMock)) return;
      enemyMock.isColliding("boundary");
      enemyMock.enterState("idle");
    };

    expect(() => enemyAIContinuation(enemy)).not.toThrow();
    expect(enemy.enterState).not.toHaveBeenCalled();
  });
});
