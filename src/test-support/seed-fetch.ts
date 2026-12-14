/**
 * `globals: { fetch }` in jest.config.js only reaches suites jest runs
 * in-band; worker processes serialize the config and drop the function, so
 * a jsdom environment can end up without global fetch. Seed a placeholder
 * before any spyOn(global, "fetch") so the spy has a target everywhere.
 */
export function seedFetch(): void {
  const target = globalThis as unknown as Record<string, unknown>;
  if (typeof target.fetch !== "function") {
    target.fetch = () =>
      Promise.reject(new Error("fetch must be mocked in tests"));
  }
}
