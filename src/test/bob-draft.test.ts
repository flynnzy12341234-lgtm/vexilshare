import { describe, expect, it } from "vitest";
import { saveBobDraft, takeBobDraft } from "@/lib/bob-draft";

describe("generator draft handoff", () => {
  it("preserves the generated HTML and selected category for Share Code, then consumes it once", () => {
    const values = new Map<string, string>();
    const storage = {
      setItem: (key: string, value: string) => { values.set(key, value); },
      getItem: (key: string) => values.get(key) ?? null,
      removeItem: (key: string) => { values.delete(key); },
    };
    const draft = { title: "snake", description: "A snake game", code: "<!doctype html><html></html>", language: "html" as const, category: "games" as const };
    saveBobDraft(storage, draft);
    expect(takeBobDraft(storage)).toEqual(draft);
    expect(takeBobDraft(storage)).toBeNull();
  });
  it("discards malformed saved drafts", () => {
    expect(takeBobDraft({ getItem: () => '{"language":"python"}', removeItem: () => {} })).toBeNull();
  });
});