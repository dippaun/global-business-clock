import { describe, expect, it } from "vitest";
import { isOpen, nextOpenAfter, statusAt } from "../src/shared/hours";
import { DEFAULT_MARKETS } from "../src/shared/defaults";
import type { Market } from "../src/shared/types";
import { zonedWallTimeToUtc } from "../src/shared/time";

const india = DEFAULT_MARKETS.find((m) => m.id === "in-ahmedabad")!;
const usa = DEFAULT_MARKETS.find((m) => m.id === "us-newyork")!;
const saudi = DEFAULT_MARKETS.find((m) => m.id === "sa-riyadh")!;

function atZone(
  zone: string,
  y: number,
  m: number,
  d: number,
  hh: number,
  mm: number,
): Date {
  return zonedWallTimeToUtc(y, m, d, hh, mm, zone);
}

describe("working-hours boundaries", () => {
  it("opens at the start minute and closes at the end minute", () => {
    // Wednesday 30 Dec 2026
    expect(statusAt(atZone(india.timeZone, 2026, 12, 30, 9, 29), india.timeZone, india.schedule).open).toBe(false);
    expect(statusAt(atZone(india.timeZone, 2026, 12, 30, 9, 30), india.timeZone, india.schedule).open).toBe(true);
    expect(statusAt(atZone(india.timeZone, 2026, 12, 30, 18, 29), india.timeZone, india.schedule).open).toBe(true);
    expect(statusAt(atZone(india.timeZone, 2026, 12, 30, 18, 30), india.timeZone, india.schedule).open).toBe(false);
  });

  it("treats Saturday and Sunday as closed for a Monday–Friday market", () => {
    expect(isOpen(atZone(usa.timeZone, 2026, 12, 26, 11, 0), usa)).toBe(false); // Saturday
    expect(isOpen(atZone(usa.timeZone, 2026, 12, 27, 11, 0), usa)).toBe(false); // Sunday
    expect(isOpen(atZone(usa.timeZone, 2026, 12, 28, 11, 0), usa)).toBe(true); // Monday
  });

  it("uses Sunday–Thursday for Saudi Arabia", () => {
    expect(isOpen(atZone(saudi.timeZone, 2026, 12, 27, 10, 0), saudi)).toBe(true); // Sunday
    expect(isOpen(atZone(saudi.timeZone, 2026, 12, 31, 10, 0), saudi)).toBe(true); // Thursday
    expect(isOpen(atZone(saudi.timeZone, 2027, 1, 1, 10, 0), saudi)).toBe(false); // Friday
    expect(isOpen(atZone(saudi.timeZone, 2027, 1, 2, 10, 0), saudi)).toBe(false); // Saturday
  });
});

describe("overnight shifts", () => {
  const night: Market = {
    id: "night",
    country: "Example",
    countryCode: "US",
    city: "Desk",
    timeZone: "America/New_York",
    schedule: { days: [1, 2, 3, 4, 5], start: "22:00", end: "06:00" },
  };

  it("is open after the evening start and before the morning end", () => {
    expect(isOpen(atZone(night.timeZone, 2026, 12, 28, 21, 59), night)).toBe(false); // Monday
    expect(isOpen(atZone(night.timeZone, 2026, 12, 28, 22, 0), night)).toBe(true);
    expect(isOpen(atZone(night.timeZone, 2026, 12, 29, 5, 59), night)).toBe(true); // Tuesday morning
    expect(isOpen(atZone(night.timeZone, 2026, 12, 29, 6, 0), night)).toBe(false);
  });

  it("keeps Saturday 05:00 open because Friday started the overnight shift", () => {
    // Friday 1 Jan 2027 is a working start day in this fixture.
    expect(isOpen(atZone(night.timeZone, 2027, 1, 1, 22, 30), night)).toBe(true);
    expect(isOpen(atZone(night.timeZone, 2027, 1, 2, 5, 0), night)).toBe(true);
    expect(isOpen(atZone(night.timeZone, 2027, 1, 2, 6, 0), night)).toBe(false);
  });

  it("stays closed on Saturday night and Sunday morning", () => {
    expect(isOpen(atZone(night.timeZone, 2027, 1, 2, 23, 0), night)).toBe(false);
    expect(isOpen(atZone(night.timeZone, 2027, 1, 3, 1, 0), night)).toBe(false);
  });
});

describe("next opening", () => {
  it("skips the weekend", () => {
    const fridayEvening = atZone(usa.timeZone, 2026, 12, 25, 18, 0); // Friday after close; 25 Dec 2026 is Friday
    const next = nextOpenAfter(fridayEvening, usa);
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: usa.timeZone,
      weekday: "short",
      hour: "2-digit",
      hourCycle: "h23",
    }).formatToParts(next);
    expect(parts.find((p) => p.type === "weekday")?.value).toBe("Mon");
  });
});
