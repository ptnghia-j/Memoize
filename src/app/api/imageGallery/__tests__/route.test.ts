/** @jest-environment node */
import { POST } from "../route";
import { getAuthSession } from "@/lib/nextauth";

jest.mock("@/lib/nextauth", () => ({
  getAuthSession: jest.fn(),
}));

const mockGenerate = jest.fn();
jest.mock("openai", () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    images: {
      generate: (...args: unknown[]) => mockGenerate(...args),
    },
  })),
}));

const mockGetAuthSession = getAuthSession as jest.Mock;

function makeRequest(body: Record<string, unknown>) {
  return new Request("http://localhost/api/imageGallery", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/imageGallery", () => {
  beforeEach(() => {
    // clearAllMocks: clears calls without wiping the mocked OpenAI
    // constructor implementation, which the route builds per request.
    jest.clearAllMocks();
    // The route guards on this key before instantiating its client.
    process.env.OPENAI_API_KEY = "test-key";
    mockGetAuthSession.mockResolvedValue({ user: { id: "user-1" } });
    mockGenerate.mockResolvedValue({ data: [] });
  });

  it("clamps amount=99 down to 5", async () => {
    const res = await POST(makeRequest({ prompt: "cat", amount: "99" }));

    expect(res.status).toBe(200);
    expect(mockGenerate).toHaveBeenCalledWith(
      expect.objectContaining({ n: 5 })
    );
  });

  it("clamps amount=0 up to 1", async () => {
    await POST(makeRequest({ prompt: "cat", amount: "0" }));

    expect(mockGenerate).toHaveBeenCalledWith(
      expect.objectContaining({ n: 1 })
    );
  });

  it("parses base-10 amounts (not base-5)", async () => {
    // In base 5, "10" would be 5; base-10 parsing keeps it at 10 -> clamped to 5.
    await POST(makeRequest({ prompt: "cat", amount: "10" }));

    expect(mockGenerate).toHaveBeenCalledWith(
      expect.objectContaining({ n: 5 })
    );
  });

  it("answers 503 when OPENAI_API_KEY is not configured", async () => {
    delete process.env.OPENAI_API_KEY;

    const res = await POST(makeRequest({ prompt: "cat", amount: "1" }));

    expect(res.status).toBe(503);
    expect(mockGenerate).not.toHaveBeenCalled();
  });
});
