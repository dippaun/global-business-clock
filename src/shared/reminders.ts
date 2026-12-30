import type { Lead, Market, ReminderRecord } from "./types";
import { isOpen, todayOpenInstant } from "./hours";
import { ymd, zonedParts } from "./time";

export function leadDueOnMarketDay(lead: Lead, market: Market, now: Date): boolean {
  if (lead.status !== "open") return false;
  if (lead.marketId !== market.id) return false;
  if (lead.snoozeUntil && new Date(lead.snoozeUntil).getTime() > now.getTime()) {
    return false;
  }
  const today = ymd(zonedParts(now, market.timeZone));
  if (!lead.date) return true;
  return lead.date <= today;
}

export function dueLeadsForMarket(
  leads: Lead[],
  market: Market,
  now: Date,
): Lead[] {
  return leads.filter((lead) => leadDueOnMarketDay(lead, market, now));
}

export function reminderKey(market: Market, now: Date): string {
  const day = ymd(zonedParts(now, market.timeZone));
  return `${market.id}|${day}|open`;
}

export interface ReminderDecision {
  market: Market;
  key: string;
  leads: Lead[];
  kind: "opening" | "missed" | "none";
}

/**
 * Decide whether a market-open reminder should fire.
 * - opening: market is open, there are due leads, and this market-day has not been reminded.
 * - missed: same, but the market opened before `sessionStartedAt` (app/extension was not watching).
 */
export function decideReminders(
  markets: Market[],
  leads: Lead[],
  existing: ReminderRecord[],
  now: Date,
  sessionStartedAt: Date,
): ReminderDecision[] {
  const seen = new Set(existing.map((r) => r.key));
  const out: ReminderDecision[] = [];

  for (const market of markets) {
    if (market.isHome) continue;
    const due = dueLeadsForMarket(leads, market, now);
    if (due.length === 0) continue;
    if (!isOpen(now, market)) continue;
    const key = reminderKey(market, now);
    if (seen.has(key)) continue;

    const openedAt = todayOpenInstant(now, market);
    const missed =
      !!openedAt &&
      openedAt.getTime() < sessionStartedAt.getTime() &&
      openedAt.getTime() <= now.getTime();

    out.push({
      market,
      key,
      leads: due,
      kind: missed ? "missed" : "opening",
    });
  }
  return out;
}

export function todaysTodos(
  markets: Market[],
  leads: Lead[],
  now: Date,
): { market: Market; leads: Lead[]; open: boolean }[] {
  return markets
    .filter((m) => !m.isHome)
    .map((market) => ({
      market,
      leads: dueLeadsForMarket(leads, market, now),
      open: isOpen(now, market),
    }))
    .filter((row) => row.leads.length > 0 && row.open);
}
