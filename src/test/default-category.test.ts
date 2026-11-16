import { describe, expect, it } from "vitest";

import { CATEGORIES, DEFAULT_CATEGORY } from "@/lib/auth";

describe("default landing filter", () => {
  it("opens the home page on the games tab", () => {
    expect(DEFAULT_CATEGORY).toBe("games");
  });

  it("games is a real category button", () => {
    expect(CATEGORIES).toContain("games");
  });
});
