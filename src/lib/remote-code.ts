import { z } from "zod";

export const executionInput = z.object({
  languageId: z.number().int().positive(),
  code: z.string().min(1).max(65536),
  stdin: z.string().max(8192),
});

export type ExecutionLanguage = { id: number; name: string };
export type ExecutionResult = {
  stdout: string | null;
  stderr: string | null;
  compile_output: string | null;
  message: string | null;
  status: { id: number; description: string };
};

export function matchExecutionLanguage(languages: ExecutionLanguage[], label: string): number | null {
  const normalized = label.trim().toLowerCase();
  const aliases: Record<string, string> = {
    js: "javascript", node: "javascript", nodejs: "javascript",
    ts: "typescript", py: "python", "csharp": "c#", "c sharp": "c#",
    cpp: "c++", "cxx": "c++", sh: "bash", golang: "go", rb: "ruby",
    rs: "rust", "objective-c": "objective-c",
  };
  const target = aliases[normalized] ?? normalized;
  return languages.find((language) => {
    const name = language.name.toLowerCase();
    return name === target || name.startsWith(`${target} (`);
  })?.id ?? null;
}

export function executionOutput(result: ExecutionResult): string {
  return [result.compile_output, result.stdout, result.stderr, result.message]
    .filter(Boolean).join("\n") || "(no output)";
}