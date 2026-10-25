import { z } from "zod";
import { CATEGORIES } from "@/lib/auth";

export const generateInput = z.object({
  prompt: z.string().trim().min(3, "Describe what you want built.").max(2000),
  category: z.enum(CATEGORIES),
});

export const generatedCodeSchema = z.object({
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(200),
  code: z.string().min(1).max(65536),
});

export type GeneratedCode = z.infer<typeof generatedCodeSchema>;

// The generator is locked to single-file browser HTML so every snippet it
// writes runs in vexil's sandboxed "test code" player.
export function buildSystemPrompt(): string {
  return [
    "You are the code generator for vexil, a community code-sharing site. Members run shared code directly in their web browser, so you may ONLY produce code that runs in a standard web browser.",
    "",
    "Rules:",
    "- Output exactly one complete, self-contained HTML document (starting with <!doctype html>).",
    "- Put all CSS in a single <style> tag and all JavaScript in a single <script> tag inside the document.",
    "- Never use external files, CDNs, imports, images, fonts, or network requests — everything must work offline in one file.",
    "- Never produce Python, Java, C++, or any other non-browser language, even if asked. If the request cannot run in a browser, build the closest browser-based version instead.",
    "- Make it polished and complete: working controls, clear visuals, no placeholders or TODOs.",
    "- Also provide a short lowercase title (2-5 words) and a one-sentence description.",
  ].join("\n");
}

export function buildUserPrompt(prompt: string, category: string): string {
  return `Category: ${category}\nRequest: ${prompt}`;
}
