export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface WorkSchedule {
  /** 0 = Sunday … 6 = Saturday, in the market's own time zone. */
  days: Weekday[];
  /** HH:MM, inclusive start. */
  start: string;
  /** HH:MM, exclusive end. If end <= start, the shift runs overnight. */
  end: string;
}

export interface Market {
  id: string;
  country: string;
  countryCode: string;
  city: string;
  timeZone: string;
  schedule: WorkSchedule;
  isHome?: boolean;
}

export type LeadStatus = "open" | "done";

export interface Lead {
  id: string;
  name: string;
  company: string;
  marketId: string;
  action: string;
  /** YYYY-MM-DD in the market's calendar, optional. */
  date?: string;
  notes?: string;
  status: LeadStatus;
  snoozeUntil?: string;
  createdAt: string;
  doneAt?: string;
}

export interface SiteOverride {
  host: string;
  countryCode: string;
  marketId?: string;
  savedAt: string;
}

export interface AppSettings {
  use24h: boolean;
  homeMarketId: string;
  setupDone: boolean;
  barCollapsedDefault: boolean;
}

export interface ReminderRecord {
  key: string;
  marketId: string;
  leadIds: string[];
  firedAt: string;
  missed: boolean;
  acknowledged: boolean;
}

export interface AppState {
  version: 1;
  markets: Market[];
  leads: Lead[];
  settings: AppSettings;
  reminders: ReminderRecord[];
  siteOverrides: SiteOverride[];
}

export interface SyncPayload {
  version: 1;
  updatedAt: string;
  markets: Market[];
  leads: Lead[];
  settings: AppSettings;
  siteOverrides: SiteOverride[];
  reminders: ReminderRecord[];
}

export type DetectionConfidence = "certain" | "uncertain" | "none";

export interface CountryHit {
  countryCode: string;
  country: string;
  score: number;
  reasons: string[];
}

export interface DetectionResult {
  countryCode: string | null;
  country: string | null;
  confidence: DetectionConfidence;
  basis: string;
  alternatives: CountryHit[];
  uncertainReason?: string;
}
