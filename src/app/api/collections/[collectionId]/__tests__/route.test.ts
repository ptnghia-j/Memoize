/** @jest-environment node */
import { PATCH } from "../route";
import { getAuthSession } from "@/lib/nextauth";
import { prisma } from "@/lib/db";

jest.mock("@/lib/nextauth", () => ({
  getAuthSession: jest.fn(),
}));

const mockFindUnique = jest.fn();
const mockUpdate = jest.fn();
jest.mock("@/lib/db", () => ({
  prisma: {
    collection: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
      update: (...args: unknown[]) => mockUpdate(...args),
    },
  },
}));

const mockGetAuthSession = getAuthSession as jest.Mock;

function makeRequest(body: unknown) {
  return new Request("http://localhost/api/collections/c1", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function routeParams() {
  return { params: Promise.resolve({ collectionId: "c1" }) };
}

describe("PATCH /api/collections/[collectionId]", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockGetAuthSession.mockResolvedValue({ user: { id: "user-1" } });
  });

  it("returns 404 when the collection does not belong to the session user", async () => {
    mockFindUnique.mockResolvedValue(null);

    const res = await PATCH(makeRequest({ title: "New title" }), routeParams());

    expect(res.status).toBe(404);
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("rejects fields outside the allowlist with 400 and writes nothing", async () => {
    const res = await PATCH(
      makeRequest({ title: "New title", isPublished: true, userId: "attacker" }),
      routeParams()
    );

    expect(res.status).toBe(400);
    expect(mockFindUnique).not.toHaveBeenCalled();
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("updates only the allowlisted posted fields", async () => {
    mockFindUnique.mockResolvedValue({ id: "c1", userId: "user-1" });
    mockUpdate.mockResolvedValue({ id: "c1", title: "New title" });

    const res = await PATCH(makeRequest({ title: "New title" }), routeParams());

    expect(res.status).toBe(200);
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: "c1" },
      data: { title: "New title" },
    });
  });

  it("returns 401 without a session", async () => {
    mockGetAuthSession.mockResolvedValue(null);

    const res = await PATCH(makeRequest({ title: "x" }), routeParams());

    expect(res.status).toBe(401);
  });
});
