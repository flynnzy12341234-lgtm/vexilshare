import { describe, expect, it } from "vitest";
import { buildSystemPrompt, buildUserPrompt, generateInput, generatedCodeSchema } from "@/lib/ai-code";

describe("ai code generator guardrails", () => {
  it("restricts generation to a single self-contained browser html file", () => {
    const prompt = buildSystemPrompt().toLowerCase();
    expect(prompt).toContain("self-contained html document");
    expect(prompt).toContain("never use external files");
    expect(prompt).toContain("never produce python, java, c++");
  });

  it("demands finished, polished output with sound and working controls", () => {
    const prompt = buildSystemPrompt().toLowerCase();
    expect(prompt).toContain("web audio api");
    expect(prompt).toContain("requestanimationframe");
    expect(prompt).toContain("no placeholders");
  });

  it("passes the member's request and category through to the model", () => {
    expect(buildUserPrompt("a snake game", "games")).toBe("Category: games\nRequest: a snake game");
  });

  it("rejects empty or oversized prompts", () => {
    expect(generateInput.safeParse({ prompt: "  ", category: "games" }).success).toBe(false);
    expect(generateInput.safeParse({ prompt: "x".repeat(2001), category: "games" }).success).toBe(false);
    expect(generateInput.safeParse({ prompt: "a pong clone", category: "games" }).success).toBe(true);
  });

  it("rejects unknown categories", () => {
    expect(generateInput.safeParse({ prompt: "a pong clone", category: "firmware" }).success).toBe(false);
  });

  it("requires title, description, and code in the generated result", () => {
    expect(generatedCodeSchema.safeParse({ title: "pong", description: "a pong game", code: "<!doctype html>" }).success).toBe(true);
    expect(generatedCodeSchema.safeParse({ title: "pong", code: "<!doctype html>" }).success).toBe(false);
  });
});
