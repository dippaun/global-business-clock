import type { Market } from "./types";
import { isOpen } from "./hours";
import {
  addCalendarDays,
  formatClock,
  formatDateLong,
  ymd,
  zonedParts,
  zonedWallTimeToUtc,
} from "./time";

export interface MeetingSlot {
  start: Date;
  end: Date;
  labelHome: string;
}

export interface MeetingPlan {
  dateLabel: string;
  shared: MeetingSlot[];
  hasShared: boolean;
  leastBad: MeetingSlot | null;
  leastBadNote: string | null;
  message: string;
}

const STEP_MIN = 15;

function homeDayBounds(
  date: Date,
  homeZone: string,
): { start: Date; end: Date; year: number; month: number; day: number } {
  const parts = zonedParts(date, homeZone);
  const start = zonedWallTimeToUtc(parts.year, parts.month, parts.day, 0, 0, homeZone);
  const next = addCalendarDays(parts.year, parts.month, parts.day, 1);
  const end = zonedWallTimeToUtc(next.year, next.month, next.day, 0, 0, homeZone);
  return { start, end, year: parts.year, month: parts.month, day: parts.day };
}

function slotLabel(start: Date, end: Date, homeZone: string, use24h: boolean): string {
  return `${formatClock(start, homeZone, use24h)} – ${formatClock(end, homeZone, use24h)}`;
}

function mergeSlots(
  opens: Date[],
  homeZone: string,
  use24h: boolean,
): MeetingSlot[] {
  if (opens.length === 0) return [];
  const slots: MeetingSlot[] = [];
  let runStart = opens[0];
  let prev = opens[0];
  for (let i = 1; i < opens.length; i++) {
    const cur = opens[i];
    if (cur.getTime() - prev.getTime() === STEP_MIN * 60000) {
      prev = cur;
      continue;
    }
    const end = new Date(prev.getTime() + STEP_MIN * 60000);
    slots.push({
      start: runStart,
      end,
      labelHome: slotLabel(runStart, end, homeZone, use24h),
    });
    runStart = cur;
    prev = cur;
  }
  const end = new Date(prev.getTime() + STEP_MIN * 60000);
  slots.push({
    start: runStart,
    end,
    labelHome: slotLabel(runStart, end, homeZone, use24h),
  });
  return slots;
}

function outsideCount(instant: Date, markets: Market[]): number {
  return markets.reduce((n, m) => n + (isOpen(instant, m) ? 0 : 1), 0);
}

/**
 * Shared working-hours windows on the home-market calendar date of `date`.
 * All selected markets, including home, must be inside their own working hours.
 */
export function planMeeting(
  date: Date,
  markets: Market[],
  home: Market,
  use24h = false,
): MeetingPlan {
  const selected = markets.length ? markets : [home];
  const bounds = homeDayBounds(date, home.timeZone);
  const sharedStarts: Date[] = [];
  const stepMs = STEP_MIN * 60000;

  for (let t = bounds.start.getTime(); t < bounds.end.getTime(); t += stepMs) {
    const instant = new Date(t);
    if (selected.every((m) => isOpen(instant, m))) sharedStarts.push(instant);
  }

  const shared = mergeSlots(sharedStarts, home.timeZone, use24h);
  const dateLabel = formatDateLong(bounds.start, home.timeZone);

  if (shared.length > 0) {
    return {
      dateLabel,
      shared,
      hasShared: true,
      leastBad: null,
      leastBadNote: null,
      message: `Shared working hours on ${dateLabel}`,
    };
  }

  // Least-bad: 60-minute window with the fewest markets outside hours.
  // Tie-break: closer to home midday, then earlier.
  const windowSteps = 4;
  let best: { start: Date; score: number; dist: number } | null = null;
  const midday = zonedWallTimeToUtc(bounds.year, bounds.month, bounds.day, 13, 0, home.timeZone);

  for (
    let t = bounds.start.getTime();
    t + windowSteps * stepMs <= bounds.end.getTime();
    t += stepMs
  ) {
    let score = 0;
    for (let s = 0; s < windowSteps; s++) {
      score += outsideCount(new Date(t + s * stepMs), selected);
    }
    const start = new Date(t);
    const dist = Math.abs(start.getTime() - midday.getTime());
    if (
      !best ||
      score < best.score ||
      (score === best.score && dist < best.dist) ||
      (score === best.score && dist === best.dist && start < best.start)
    ) {
      best = { start, score, dist };
    }
  }

  let leastBad: MeetingSlot | null = null;
  let leastBadNote: string | null = null;
  if (best) {
    const end = new Date(best.start.getTime() + 60 * 60000);
    leastBad = {
      start: best.start,
      end,
      labelHome: slotLabel(best.start, end, home.timeZone, use24h),
    };
    const closed = selected.filter((m) => {
      // Market counts as compromised if it is closed for any minute of the window.
      for (let s = 0; s < windowSteps; s++) {
        if (!isOpen(new Date(best!.start.getTime() + s * stepMs), m)) return true;
      }
      return false;
    });
    leastBadNote = closed.length
      ? `No shared slot. Least-bad hour still falls outside working hours for: ${closed
          .map((m) => `${m.country} (${m.city})`)
          .join(", ")}.`
      : "No shared slot.";
  }

  return {
    dateLabel,
    shared,
    hasShared: false,
    leastBad,
    leastBadNote,
    message: `No shared working-hours slot on ${dateLabel} for the selected markets.`,
  };
}

export function convertInstant(
  instant: Date,
  markets: Market[],
  use24h: boolean,
): { market: Market; time: string; date: string; open: boolean }[] {
  return markets.map((market) => ({
    market,
    time: formatClock(instant, market.timeZone, use24h),
    date: formatDateLong(instant, market.timeZone),
    open: isOpen(instant, market),
  }));
}

export function homeDateKey(date: Date, homeZone: string): string {
  return ymd(zonedParts(date, homeZone));
}
