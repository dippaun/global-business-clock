import { describe, expect, it } from "vitest";
import { DEFAULT_MARKETS } from "../src/shared/defaults";
import { decideReminders, dueLeadsForMarket, todaysTodos } from "../src/shared/reminders";
import type { Lead } from "../src/shared/types";
import { zonedWallTimeToUtc } from "../src/shared/time";

const brazil = DEFAULT_MARKETS.find((m) => m.id === "br-saopaulo")!;
const india = DEFAULT_MARKETS.find((m) => m.id === "in-ahmedabad")!;

function lead(partial: Partial<Lead> = {}): Lead {
  return {
    id: "lead-1",
    name: "Example contact",
    company: "Example Co",
    marketId: brazil.id,
    action: "Send quote",
    status: "open",
    createdAt: "2026-12-29T10:00:00Z",
    ...partial,
  };
}

describe("reminder triggering", () => {
  it("does not fire before the market opens", () => {
    const before = zonedWallTimeToUtc(2026, 12, 30, 8, 59, brazil.timeZone);
    const decisions = decideReminders(
      DEFAULT_MARKETS,
      [lead()],
      [],
      before,
      before,
    );
    expect(decisions).toHaveLength(0);
  });

  it("fires when working hours start and the lead is due", () => {
    const open = zonedWallTimeToUtc(2026, 12, 30, 9, 0, brazil.timeZone);
    const decisions = decideReminders(DEFAULT_MARKETS, [lead()], [], open, open);
    expect(decisions).toHaveLength(1);
    expect(decisions[0].kind).toBe("opening");
    expect(decisions[0].market.id).toBe(brazil.id);
  });

  it("marks a reminder missed if the market opened before this session", () => {
    const opened = zonedWallTimeToUtc(2026, 12, 30, 9, 0, brazil.timeZone);
    const later = zonedWallTimeToUtc(2026, 12, 30, 11, 0, brazil.timeZone);
    const decisions = decideReminders(DEFAULT_MARKETS, [lead()], [], later, later);
    expect(decisions[0].kind).toBe("missed");
    expect(opened.getTime()).toBeLessThan(later.getTime());
  });

  it("does not fire again after the market-day reminder was recorded", () => {
    const open = zonedWallTimeToUtc(2026, 12, 30, 10, 0, brazil.timeZone);
    const first = decideReminders(DEFAULT_MARKETS, [lead()], [], open, open);
    const again = decideReminders(
      DEFAULT_MARKETS,
      [lead()],
      [
        {
          key: first[0].key,
          marketId: brazil.id,
          leadIds: ["lead-1"],
          firedAt: open.toISOString(),
          missed: false,
          acknowledged: false,
        },
      ],
      open,
      open,
    );
    expect(again).toHaveLength(0);
  });

  it("ignores done, future, and snoozed leads", () => {
    const open = zonedWallTimeToUtc(2026, 12, 30, 10, 0, brazil.timeZone);
    expect(dueLeadsForMarket([lead({ status: "done" })], brazil, open)).toHaveLength(0);
    expect(dueLeadsForMarket([lead({ date: "2026-12-31" })], brazil, open)).toHaveLength(0);
    expect(
      dueLeadsForMarket(
        [lead({ snoozeUntil: new Date(open.getTime() + 3600000).toISOString() })],
        brazil,
        open,
      ),
    ).toHaveLength(0);
    expect(dueLeadsForMarket([lead({ date: "2026-12-30" })], brazil, open)).toHaveLength(1);
  });

  it("lists today's to-dos only while that market is open", () => {
    const open = zonedWallTimeToUtc(2026, 12, 30, 10, 0, brazil.timeZone);
    const closed = zonedWallTimeToUtc(2026, 12, 30, 19, 0, brazil.timeZone);
    expect(todaysTodos(DEFAULT_MARKETS, [lead()], open)).toHaveLength(1);
    expect(todaysTodos(DEFAULT_MARKETS, [lead()], closed)).toHaveLength(0);
    expect(india.isHome).toBe(true);
  });
});
