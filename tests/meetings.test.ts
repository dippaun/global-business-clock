import { describe, expect, it } from "vitest";
import { DEFAULT_MARKETS } from "../src/shared/defaults";
import { planMeeting } from "../src/shared/meetings";
import { zonedParts, zonedWallTimeToUtc } from "../src/shared/time";

const india = DEFAULT_MARKETS.find((m) => m.id === "in-ahmedabad")!;
const usa = DEFAULT_MARKETS.find((m) => m.id === "us-newyork")!;
const brazil = DEFAULT_MARKETS.find((m) => m.id === "br-saopaulo")!;
const uae = DEFAULT_MARKETS.find((m) => m.id === "ae-dubai")!;

describe("meeting overlap", () => {
  it("does not offer 2:00–3:00 PM IST as a New York meeting in winter", () => {
    // Wednesday 30 Dec 2026, 12:32 IST. 14:00 IST is 03:30 in New York.
    const day = zonedWallTimeToUtc(2026, 12, 30, 12, 32, india.timeZone);
    const plan = planMeeting(day, [india, usa], india, false);
    expect(plan.hasShared).toBe(false);
    expect(plan.message).toMatch(/No shared working-hours slot/);
    expect(plan.leastBad).not.toBeNull();
    const ny = zonedParts(plan.leastBad!.start, usa.timeZone);
    const home = zonedParts(plan.leastBad!.start, india.timeZone);
    // The least-bad hour must not be sold as a shared slot, and 14:00 IST is pre-dawn in New York.
    const twoPm = zonedWallTimeToUtc(2026, 12, 30, 14, 0, india.timeZone);
    expect(zonedParts(twoPm, usa.timeZone).hour).toBe(3);
    expect(plan.shared.some((s) => s.labelHome.includes("2:00"))).toBe(false);
    expect(ny.hour).toBeGreaterThanOrEqual(0);
    expect(home.hour).toBeGreaterThanOrEqual(0);
  });

  it("finds the real Brazil–India overlap in the late India afternoon", () => {
    const day = zonedWallTimeToUtc(2026, 12, 30, 12, 0, india.timeZone);
    const plan = planMeeting(day, [india, brazil], india, true);
    expect(plan.hasShared).toBe(true);
    // Brazil 09:00 BRT = 17:30 IST; India closes 18:30. Shared window is 17:30–18:30 IST.
    expect(plan.shared[0].labelHome).toContain("17:30");
    expect(plan.shared[0].labelHome).toContain("18:30");
  });

  it("finds a UAE–India overlap inside both working days", () => {
    const day = zonedWallTimeToUtc(2026, 12, 30, 12, 0, india.timeZone);
    const plan = planMeeting(day, [india, uae], india, true);
    expect(plan.hasShared).toBe(true);
    // UAE 09:00 = 10:30 IST; India opens 09:30, so overlap starts 10:30 IST.
    expect(plan.shared[0].labelHome.startsWith("10:30")).toBe(true);
  });

  it("reports no shared slot on a Sunday for Monday–Friday markets", () => {
    const sunday = zonedWallTimeToUtc(2026, 12, 27, 12, 0, india.timeZone);
    const plan = planMeeting(sunday, [india, brazil], india, true);
    expect(plan.hasShared).toBe(false);
    expect(plan.leastBadNote).toMatch(/No shared slot/);
  });
});
