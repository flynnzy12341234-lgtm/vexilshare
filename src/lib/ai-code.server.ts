// Server-only: holds the AI gateway key and prompts. Never import from client code.
import { createOpenAI } from "@ai-sdk/openai";
import { Output, streamText } from "ai";
import { buildSystemPrompt, buildUserPrompt, generatedCodeSchema, type GeneratedCode } from "@/lib/ai-code";

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1";
const MODEL = "openai/gpt-6-astra";
const RUN_ID_HEADER = "X-Lovable-AIG-Run-ID";

function createRunIdFetch(initialRunId?: string) {
  let runId = initialRunId?.trim() || undefined;
  return {
    fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      if (runId && !headers.has(RUN_ID_HEADER)) headers.set(RUN_ID_HEADER, runId);
      const response = await fetch(input, { ...init, headers });
      runId ??= response.headers.get(RUN_ID_HEADER)?.trim() || undefined;
      return response;
    },
  };
}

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
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("AI is not configured correctly. Please try again later.");

  const runIdFetch = createRunIdFetch(request.headers.get(RUN_ID_HEADER)?.trim() || undefined);
  const provider = createOpenAI({
    baseURL: GATEWAY_URL,
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: runIdFetch.fetch,
  });

  try {
    const result = streamText({
      model: provider.responses(MODEL),
      system: buildSystemPrompt(),
      messages: [{ role: "user", content: buildUserPrompt(prompt, category) }],
      output: Output.object({ schema: generatedCodeSchema }),
      abortSignal: request.signal,
      maxRetries: 0,
      providerOptions: {
        openai: {
          store: false,
          forceReasoning: true,
          reasoningEffort: "medium",
          reasoningSummary: "auto",
          include: ["reasoning.encrypted_content"],
        },
      },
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
