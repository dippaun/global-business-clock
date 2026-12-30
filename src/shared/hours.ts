import type { Market, WorkSchedule } from "./types";
import {
  addCalendarDays,
  diffMinutes,
  formatDiff,
  hm,
  minutesOfDay,
  parseHm,
  weekdayOfYmd,
  ymd,
  zonedParts,
  zonedWallTimeToUtc,
  type ZonedParts,
} from "./time";

export interface HoursStatus {
  open: boolean;
  overnight: boolean;
  localDate: string;
  localTime: string;
  weekday: number;
  reason: string;
}

function scheduleMinutes(schedule: WorkSchedule): {
  start: number;
  end: number;
  overnight: boolean;
} {
  const start = parseHm(schedule.start);
  const end = parseHm(schedule.end);
  const startM = minutesOfDay(start.hour, start.minute);
  const endM = minutesOfDay(end.hour, end.minute);
  return { start: startM, end: endM, overnight: endM <= startM };
}

function dayIsWorking(schedule: WorkSchedule, weekday: number): boolean {
  return schedule.days.includes(weekday as WorkSchedule["days"][number]);
}

export function isOvernight(schedule: WorkSchedule): boolean {
  return scheduleMinutes(schedule).overnight;
}

/**
 * Working-hours check in the market zone.
 * Start is inclusive, end is exclusive.
 * Overnight shifts belong to the weekday on which they start.
 */
export function statusAt(
  date: Date,
  timeZone: string,
  schedule: WorkSchedule,
): HoursStatus {
  const parts = zonedParts(date, timeZone);
  const { start, end, overnight } = scheduleMinutes(schedule);
  const nowM = minutesOfDay(parts.hour, parts.minute);
  const localDate = ymd(parts);
  const localTime = hm(parts);

  if (!overnight) {
    const open =
      dayIsWorking(schedule, parts.weekday) && nowM >= start && nowM < end;
    return {
      open,
      overnight,
      localDate,
      localTime,
      weekday: parts.weekday,
      reason: open
        ? "Within working hours"
        : dayIsWorking(schedule, parts.weekday)
          ? nowM < start
            ? "Before opening"
            : "After closing"
          : "Non-working day",
    };
  }

  // Evening portion: today is a working start day and time >= start.
  if (dayIsWorking(schedule, parts.weekday) && nowM >= start) {
    return {
      open: true,
      overnight,
      localDate,
      localTime,
      weekday: parts.weekday,
      reason: "Within overnight working hours",
    };
  }

  // Morning portion: yesterday started an overnight shift and time < end.
  const prev = addCalendarDays(parts.year, parts.month, parts.day, -1);
  const prevWeekday = weekdayOfYmd(prev.year, prev.month, prev.day);
  if (dayIsWorking(schedule, prevWeekday) && nowM < end) {
    return {
      open: true,
      overnight,
      localDate,
      localTime,
      weekday: parts.weekday,
      reason: "Within overnight working hours",
    };
  }

  return {
    open: false,
    overnight,
    localDate,
    localTime,
    weekday: parts.weekday,
    reason: dayIsWorking(schedule, parts.weekday) || dayIsWorking(schedule, prevWeekday)
      ? "Outside overnight working hours"
      : "Non-working day",
  };
}

export function isOpen(date: Date, market: Market): boolean {
  return statusAt(date, market.timeZone, market.schedule).open;
}

function startInstantOn(
  parts: Pick<ZonedParts, "year" | "month" | "day">,
  schedule: WorkSchedule,
  timeZone: string,
): Date {
  const start = parseHm(schedule.start);
  return zonedWallTimeToUtc(
    parts.year,
    parts.month,
    parts.day,
    start.hour,
    start.minute,
    timeZone,
  );
}

/** Next instant at which this market's working hours begin, strictly after `date` if currently open? 
 * If currently closed, the next opening. If currently open, the opening of the current shift. */
export function currentOrNextOpen(
  date: Date,
  market: Market,
): { at: Date; alreadyOpen: boolean } {
  if (isOpen(date, market)) {
    return { at: date, alreadyOpen: true };
  }
  const parts = zonedParts(date, market.timeZone);
  for (let i = 0; i < 16; i++) {
    const day = addCalendarDays(parts.year, parts.month, parts.day, i);
    const weekday = weekdayOfYmd(day.year, day.month, day.day);
    if (!dayIsWorking(market.schedule, weekday)) continue;
    const openAt = startInstantOn(day, market.schedule, market.timeZone);
    if (openAt.getTime() > date.getTime()) {
      return { at: openAt, alreadyOpen: false };
    }
  }
  // Fallback: should not happen for a schedule with at least one day.
  return { at: new Date(date.getTime() + 86400000), alreadyOpen: false };
}

export function nextOpenAfter(date: Date, market: Market): Date {
  const parts = zonedParts(date, market.timeZone);
  for (let i = 0; i < 16; i++) {
    const day = addCalendarDays(parts.year, parts.month, parts.day, i);
    const weekday = weekdayOfYmd(day.year, day.month, day.day);
    if (!dayIsWorking(market.schedule, weekday)) continue;
    const openAt = startInstantOn(day, market.schedule, market.timeZone);
    if (openAt.getTime() > date.getTime()) return openAt;
  }
  return new Date(date.getTime() + 86400000);
}

export function todayOpenInstant(date: Date, market: Market): Date | null {
  const parts = zonedParts(date, market.timeZone);
  if (!dayIsWorking(market.schedule, parts.weekday)) {
    // Overnight morning can still be "today's" continuation; opening was yesterday.
    if (isOvernight(market.schedule) && isOpen(date, market)) {
      const prev = addCalendarDays(parts.year, parts.month, parts.day, -1);
      return startInstantOn(prev, market.schedule, market.timeZone);
    }
    return null;
  }
  return startInstantOn(parts, market.schedule, market.timeZone);
}

export interface OverlapVerdict {
  marketOpen: boolean;
  homeOpen: boolean;
  overlappingNow: boolean;
  summary: string;
  nextSharedOpen: Date | null;
}

export function overlapWithHome(
  date: Date,
  market: Market,
  home: Market,
): OverlapVerdict {
  const marketOpen = isOpen(date, market);
  const homeOpen = isOpen(date, home);
  const overlappingNow = marketOpen && homeOpen;

  if (overlappingNow) {
    return {
      marketOpen,
      homeOpen,
      overlappingNow,
      summary: "Open now, and India is also in working hours",
      nextSharedOpen: date,
    };
  }

  const nextShared = findNextSharedOpen(date, market, home);
  let summary: string;
  if (marketOpen && !homeOpen) {
    summary = "Market is open, but India is outside working hours";
  } else if (!marketOpen && homeOpen) {
    summary = "India is in working hours, but this market is closed";
  } else {
    summary = "Both this market and India are outside working hours";
  }
  if (nextShared) {
    summary += `. Next shared window starts ${nextShared.toISOString()}`;
  } else {
    summary += ". No shared working-hours window in the next two weeks";
  }
  return {
    marketOpen,
    homeOpen,
    overlappingNow,
    summary,
    nextSharedOpen: nextShared,
  };
}

export function findNextSharedOpen(
  date: Date,
  market: Market,
  home: Market,
): Date | null {
  // Scan forward in 15-minute steps for 14 days. Cheap and DST-safe.
  const step = 15 * 60 * 1000;
  const end = date.getTime() + 14 * 86400000;
  let t = Math.ceil(date.getTime() / step) * step;
  if (isOpen(date, market) && isOpen(date, home)) return date;
  for (; t <= end; t += step) {
    const instant = new Date(t);
    if (isOpen(instant, market) && isOpen(instant, home)) return instant;
  }
  return null;
}

export function diffLabel(date: Date, homeZone: string, marketZone: string): string {
  return formatDiff(diffMinutes(date, homeZone, marketZone));
}

export function describeNextOpen(
  date: Date,
  market: Market,
  displayZone: string,
  use24h: boolean,
): string {
  const next = nextOpenAfter(date, market);
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: displayZone,
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: !use24h,
  }).format(next);
  return time;
}
