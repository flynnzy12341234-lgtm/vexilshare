// Server-only: holds the AI provider key and prompts. Never import from client code.
import { createOpenAI } from "@ai-sdk/openai";
import { Output, streamText } from "ai";
import { buildSystemPrompt, buildUserPrompt, generatedCodeSchema, type GeneratedCode } from "@/lib/ai-code";

// Gemini's OpenAI-compatible endpoint — generation bills to the project's own
// Gemini key, never to Lovable workspace credits.
const GATEWAY_URL = "https://generativelanguage.googleapis.com/v1beta/openai";
const MODEL = "gemini-3.5-flash";

function errorStatus(error: unknown): number | undefined {
  if (error && typeof error === "object" && "statusCode" in error) {
    const status = (error as { statusCode?: unknown }).statusCode;
    if (typeof status === "number") return status;
  }
  return undefined;
}

function safeErrorMessage(error: unknown): string {
  const status = errorStatus(error);
  if (status === 401) return "AI is not configured correctly. Please try again later.";
  if (status === 402) return "AI credits are used up for now. Please try again later.";
  if (status === 403) return "AI generation is not available right now. Please try again later.";
  if (status === 429) return "The AI is busy right now. Please wait a moment and try again.";
  if (status !== undefined && status >= 500) return "The AI service had a hiccup. Please try again.";
  return "Generation failed. Please try again.";
}

export async function generateBrowserCode(
  request: Request,
  prompt: string,
  category: string,
): Promise<GeneratedCode> {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) throw new Error("AI is not configured correctly. Please try again later.");

  const provider = createOpenAI({
    baseURL: GATEWAY_URL,
    apiKey,
  });

  try {
    const result = streamText({
      model: provider.chat(MODEL),
      system: buildSystemPrompt(),
      messages: [{ role: "user", content: buildUserPrompt(prompt, category) }],
      output: Output.object({ schema: generatedCodeSchema }),
      abortSignal: request.signal,
      maxRetries: 0,
    });
    // Stream is consumed server-side; only the final object crosses the RPC boundary.
    const output = await result.output;
    if (!output) throw new Error("empty");
    return generatedCodeSchema.parse(output);
  } catch (error) {
    console.error("[ai-code] generation failed", error);
    throw new Error(safeErrorMessage(error));
  }
}
