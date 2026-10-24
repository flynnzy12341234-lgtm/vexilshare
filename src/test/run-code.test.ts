import { describe, expect, it } from "vitest";
import { buildRunDocument, detectRunKind, detectUnsupportedLanguage } from "@/lib/run-code";

describe("code runner language detection", () => {
  it("does not execute Java imports as JavaScript even when mislabeled", () => {
    const code = 'import java.util.Random;\nimport java.util.Scanner;\npublic class ConsoleRPG {}';
    expect(detectRunKind("javascript", code)).toBe("unsupported");
    expect(detectUnsupportedLanguage(code)).toBe("Java");
  });

  it("recognizes Java class declarations without imports", () => {
    expect(detectRunKind("js", "public class Game { public static void main(String[] args) {} }" )).toBe("unsupported");
  });

  it("keeps ordinary JavaScript runnable", () => {
    const code = 'class Game {}\nconsole.log("ready");';
    expect(detectRunKind("javascript", code)).toBe("js");
    expect(buildRunDocument("js", code)).toContain(code);
  });

  it("keeps complete website code runnable", () => {
    const code = '<!doctype html><html><body><h1>Game</h1><script>console.log("ready")</script></body></html>';
    expect(detectRunKind("html", code)).toBe("html");
    expect(buildRunDocument("html", code)).toContain(code);
  });
});