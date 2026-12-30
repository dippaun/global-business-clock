import { describe, expect, it } from "vitest";
import {
  diffMinutes,
  formatDiff,
  offsetMinutes,
  zonedParts,
  zonedWallTimeToUtc,
} from "../src/shared/time";

describe("IANA time zones", () => {
  it("keeps India at UTC+5:30 with no daylight saving", () => {
    const winter = new Date("2026-01-15T12:00:00Z");
    const summer = new Date("2026-07-15T12:00:00Z");
    expect(offsetMinutes(winter, "Asia/Kolkata")).toBe(330);
    expect(offsetMinutes(summer, "Asia/Kolkata")).toBe(330);
    const parts = zonedParts(new Date("2026-12-30T07:02:00Z"), "Asia/Kolkata");
    expect(parts.hour).toBe(12);
    expect(parts.minute).toBe(32);
  });

  it("handles Sri Lanka half-hour offset and UAE / Saudi non-India offsets", () => {
    const at = new Date("2026-12-30T07:00:00Z");
    expect(offsetMinutes(at, "Asia/Colombo")).toBe(330);
    expect(diffMinutes(at, "Asia/Kolkata", "Asia/Colombo")).toBe(0);
    expect(diffMinutes(at, "Asia/Kolkata", "Asia/Dubai")).toBe(-90);
    expect(diffMinutes(at, "Asia/Kolkata", "Asia/Riyadh")).toBe(-150);
    expect(diffMinutes(at, "Asia/Kolkata", "Africa/Johannesburg")).toBe(-210);
    expect(formatDiff(-90)).toBe("−1h 30m");
    expect(formatDiff(-210)).toBe("−3h 30m");
  });

  it("applies New York daylight saving and the winter gap from India", () => {
    const winter = new Date("2026-01-15T17:00:00Z");
    const summer = new Date("2026-07-15T16:00:00Z");
    expect(offsetMinutes(winter, "America/New_York")).toBe(-300);
    expect(offsetMinutes(summer, "America/New_York")).toBe(-240);
    expect(diffMinutes(winter, "Asia/Kolkata", "America/New_York")).toBe(-630);
    expect(diffMinutes(summer, "Asia/Kolkata", "America/New_York")).toBe(-570);
    expect(formatDiff(-630)).toBe("−10h 30m");
  });

  it("resolves a New York wall time across the spring-forward gap", () => {
    // 2026-03-08 02:30 does not exist in America/New_York.
    const resolved = zonedWallTimeToUtc(2026, 3, 8, 2, 30, "America/New_York");
    const parts = zonedParts(resolved, "America/New_York");
    expect(parts.hour).toBeGreaterThanOrEqual(3);
  });

  it("keeps Brazil on UTC-3 after DST was abolished", () => {
    const jan = new Date("2026-01-15T15:00:00Z");
    const jul = new Date("2026-07-15T15:00:00Z");
    expect(offsetMinutes(jan, "America/Sao_Paulo")).toBe(-180);
    expect(offsetMinutes(jul, "America/Sao_Paulo")).toBe(-180);
    expect(diffMinutes(jan, "Asia/Kolkata", "America/Sao_Paulo")).toBe(-510);
  });
});
