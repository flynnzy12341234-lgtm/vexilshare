import { describe, expect, it } from "vitest";

import { CATEGORIES, defaultCategory } from "@/lib/auth";

describe("default landing category", () => {
  it("puts signed-in members on the games tab", () => {
    expect(defaultCategory(true)).toBe("games");
  });

  it("shows visitors every category", () => {
    expect(defaultCategory(false)).toBeNull();
  });

  it("games is a real category button", () => {
    expect(CATEGORIES).toContain("games");
  });
});
