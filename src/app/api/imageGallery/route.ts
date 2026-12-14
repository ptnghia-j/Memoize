import OpenAI from 'openai';
import { NextResponse } from 'next/server';
import { getAuthSession } from '@/lib/nextauth';

// Instantiated lazily inside the handler: a module-scope `new OpenAI()`
// throws at build time (page-data collection) whenever OPENAI_API_KEY is
// not configured in the build environment.
function getOpenAI(): OpenAI {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured");
  }
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
}

export async function POST(
  req: Request
) {
  try {
    const session = await getAuthSession();
    const body = await req.json();
    const { prompt, amount = "1", resolution = "512x512" } = body;

    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    if (!prompt) {
      return new NextResponse("Bad Request. prompt are required", { status: 400 })
    }

    if (!amount) {
      return new NextResponse("Bad Request. amount are required", { status: 400 })
    }

    if (!resolution) {
      return new NextResponse("Bad Request. resolution are required", { status: 400 })
    }

    // Parse base-10 and clamp server-side: never trust the client's amount.
    const parsedAmount = parseInt(amount, 10);
    const clampedAmount = Math.min(5, Math.max(1, Number.isNaN(parsedAmount) ? 1 : parsedAmount));

    const response = await getOpenAI().images.generate({
      prompt,
      n: clampedAmount,
      size: resolution
    })
    return NextResponse.json(response.data)

  }
  catch (error) {
    // Surface the cause instead of swallowing it: a missing API key is
    // configuration, everything else is reported to the server logs.
    if (error instanceof Error && error.message.includes("OPENAI_API_KEY")) {
      return NextResponse.json(
        { error: "Image generation is not configured" },
        { status: 503 }
      );
    }
    console.error("[imageGallery] generation failed:", error);
    return NextResponse.json({ error: "Image generation failed" }, { status: 500 });
  }
}