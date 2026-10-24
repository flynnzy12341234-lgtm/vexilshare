import { describe, expect, it } from "vitest";
import { executionInput, executionOutput, matchExecutionLanguage } from "@/lib/remote-code";
import { detectRunKind } from "@/lib/run-code";

describe("remote execution", () => {
  const languages = [{ id: 91, name: "Java (JDK 17.0.6)" }, { id: 100, name: "Python (3.12.5)" }, { id: 101, name: "TypeScript (5.6.2)" }];
  it("matches the detected Java language to its runtime", () => {
    expect(matchExecutionLanguage(languages, "Java")).toBe(91);
  });
  it("matches Python aliases", () => {
    expect(matchExecutionLanguage(languages, "py")).toBe(100);
  });
  it("routes TypeScript and Node to the remote runner instead of plain browser scripts", () => {
    expect(detectRunKind("typescript", "const value: number = 42;")).toBe("unsupported");
    expect(detectRunKind("node", "require('fs');")).toBe("unsupported");
    expect(matchExecutionLanguage(languages, "ts")).toBe(101);
  });
  it("does not pretend an unknown runtime is supported", () => {
    expect(matchExecutionLanguage(languages, "unknown")).toBeNull();
  });
  it("returns compiler errors and output without dropping diagnostics", () => {
    expect(executionOutput({ stdout: null, stderr: "error details", compile_output: "compilation failed", message: null, status: { id: 6, description: "Compilation Error" } })).toBe("compilation failed\nerror details");
  });
  it("rejects oversized source and stdin before submission", () => {
    expect(executionInput.safeParse({ languageId: 91, code: "a".repeat(65537), stdin: "" }).success).toBe(false);
    expect(executionInput.safeParse({ languageId: 91, code: "code", stdin: "a".repeat(8193) }).success).toBe(false);
    expect(executionInput.safeParse({ languageId: 91, code: "code", stdin: "input" }).success).toBe(true);
  });
});