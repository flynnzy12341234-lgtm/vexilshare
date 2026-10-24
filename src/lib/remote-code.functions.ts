import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { executionInput } from "@/lib/remote-code";

const languageSchema = z.array(z.object({ id: z.number(), name: z.string() }));
const resultSchema = z.object({
  stdout: z.string().nullable(), stderr: z.string().nullable(),
  compile_output: z.string().nullable(), message: z.string().nullable(),
  status: z.object({ id: z.number(), description: z.string() }),
});

export const getExecutionLanguages = createServerFn({ method: "GET" })
  .handler(async () => {
    const response = await fetch("https://ce.judge0.com/languages", { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`Execution service unavailable (${response.status}). Please try again later.`);
    return languageSchema.parse(await response.json());
  });

// Public by design: shared snippets can be tested by visitors. All execution
// occurs at Judge0, never on the application server or in a trusted frame.
export const executeCode = createServerFn({ method: "POST" })
  .inputValidator((input) => executionInput.parse(input))
  .handler(async ({ data }) => {
    const languagesResponse = await fetch("https://ce.judge0.com/languages", { signal: AbortSignal.timeout(10000) });
    if (!languagesResponse.ok) throw new Error(`Execution service unavailable (${languagesResponse.status}).`);
    const languages = languageSchema.parse(await languagesResponse.json());
    if (!languages.some((language) => language.id === data.languageId)) throw new Error("Choose an available language.");

    const response = await fetch("https://ce.judge0.com/submissions?base64_encoded=false", {
      method: "POST", headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        language_id: data.languageId, source_code: data.code, stdin: data.stdin,
        cpu_time_limit: 2, wall_time_limit: 5, memory_limit: 128000,
        max_file_size: 256, enable_network: false,
      }),
    });
    if (!response.ok) throw new Error(`Execution service rejected the run (${response.status}). Please try again later.`);
    const { token } = z.object({ token: z.string().uuid() }).parse(await response.json());
    for (let attempt = 0; attempt < 30; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      const poll = await fetch(`https://ce.judge0.com/submissions/${token}?base64_encoded=false&fields=stdout,stderr,compile_output,message,status`, {
        signal: AbortSignal.timeout(10000),
      });
      if (!poll.ok) throw new Error(`Cannot retrieve the execution result (${poll.status}).`);
      const result = resultSchema.parse(await poll.json());
      if (result.status.id > 2) return result;
    }
    throw new Error("The execution service is taking too long. Please try again later.");
  });