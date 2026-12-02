import { describe, expect, it } from "vitest";
import { normalizeCodeLanguage } from "@/components/CodeBlock";

describe("code language normalization", () => {
  it("recognizes common web language aliases", () => {
    expect(normalizeCodeLanguage("HTML")).toBe("markup");
    expect(normalizeCodeLanguage("JS")).toBe("javascript");
    expect(normalizeCodeLanguage("TSX")).toBe("tsx");
  });

  it("recognizes compiled-language aliases and runtime labels", () => {
    expect(normalizeCodeLanguage("C++ (GCC)")).toBe("cpp");
    expect(normalizeCodeLanguage("C#")).toBe("csharp");
    expect(normalizeCodeLanguage("Python 3.12")).toBe("python");
    expect(normalizeCodeLanguage("GoLang")).toBe("go");
  });

  it("keeps an unknown language safe for plain-text rendering", () => {
    expect(normalizeCodeLanguage("Made Up Language")).toBe("made up language");
  });
});
