import { beforeEach, describe, expect, it } from "vitest";
import {
  LEGACY_THEME_KEY,
  THEME_KEY,
  applyStoredTheme,
  readStoredTheme,
  resolveTheme,
  shouldStoreTheme,
} from "@/lib/theme-preference";

describe("dark mode preference", () => {
  beforeEach(() => localStorage.clear());

  it("keeps a signed-out visitor's own browser choice", () => {
    localStorage.setItem(THEME_KEY, "dark");
    expect(readStoredTheme()).toBe(true);
    localStorage.setItem(THEME_KEY, "light");
    expect(readStoredTheme()).toBe(false);
  });

  it("still honours the choice saved before the rename", () => {
    localStorage.setItem(LEGACY_THEME_KEY, "dark");
    expect(readStoredTheme()).toBe(true);
  });

  it("falls back to light when nothing was ever saved", () => {
    expect(readStoredTheme()).toBe(false);
  });

  it("puts the saved choice on the page on every route", () => {
    localStorage.setItem(THEME_KEY, "dark");
    expect(applyStoredTheme()).toBe(true);
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    localStorage.setItem(THEME_KEY, "light");
    expect(applyStoredTheme()).toBe(false);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("lets the account win over a device that never picked one", () => {
    expect(resolveTheme(true, false)).toBe(true);
    expect(resolveTheme(false, true)).toBe(false);
  });

  it("adopts this device's choice when the account has none yet", () => {
    expect(resolveTheme(null, true)).toBe(true);
    expect(resolveTheme(null, false)).toBe(false);
  });

  it("stores a first choice and a change, but skips a no-op", () => {
    expect(shouldStoreTheme(null, true)).toBe(true);
    expect(shouldStoreTheme(false, true)).toBe(true);
    expect(shouldStoreTheme(true, true)).toBe(false);
  });
});
