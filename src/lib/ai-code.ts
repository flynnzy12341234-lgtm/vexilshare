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
    "- Also provide a short lowercase title (2-5 words) and a one-sentence description.",
    "",
    "Quality bar — every build must feel finished, with fast, compact output:",
    "- Games: real game loop with requestAnimationFrame, score, lives or levels, win/lose states, a restart button, and increasing difficulty. Support both keyboard and mouse/touch controls so it works on phones.",
    "- Tools: every control actually works — validate input, show clear feedback, and handle edge cases (empty input, huge numbers, invalid dates) gracefully.",
    "- Sound is opt-in: omit all audio code and mute controls unless the member explicitly requests sound, audio, or music. When requested, use a compact Web Audio API implementation (no audio files), include a mute toggle, and never autoplay before the first user interaction.",
    "- Visuals: pick one strong visual direction and a cohesive color palette — never default browser styling. Use compact, minimalist CSS and a single main screen; only add elaborate effects or extra screens when requested or needed for functionality.",
    "- Layout: responsive and centered, readable at phone and desktop sizes, with a short on-screen how-to-play or usage hint.",
    "- Code quality: no placeholders, TODOs, dead buttons, or console errors. Everything visible must function.",
    "- Speed: target roughly 1,000–1,300 output tokens for simple requests. Write concise code with no comments, filler, redundant wrappers, or repeated styles. Reuse small helpers. This is a soft target, not a truncation limit: always finish the HTML document and preserve requested features, validation, responsive layout, and working controls even when more code is necessary.",
  ].join("\n");
}

export function buildUserPrompt(prompt: string, category: string): string {
  return `Category: ${category}\nRequest: ${prompt}`;
}
