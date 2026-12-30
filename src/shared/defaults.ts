import type { AppState, Market, WorkSchedule } from "./types";

const monFri: WorkSchedule["days"] = [1, 2, 3, 4, 5];
const sunThu: WorkSchedule["days"] = [0, 1, 2, 3, 4];

export const DEFAULT_MARKETS: Market[] = [
  {
    id: "in-ahmedabad",
    country: "India",
    countryCode: "IN",
    city: "Ahmedabad",
    timeZone: "Asia/Kolkata",
    schedule: { days: monFri, start: "09:30", end: "18:30" },
    isHome: true,
  },
  {
    id: "us-newyork",
    country: "USA",
    countryCode: "US",
    city: "New York",
    timeZone: "America/New_York",
    schedule: { days: monFri, start: "09:00", end: "17:00" },
  },
  {
    id: "br-saopaulo",
    country: "Brazil",
    countryCode: "BR",
    city: "São Paulo",
    timeZone: "America/Sao_Paulo",
    schedule: { days: monFri, start: "09:00", end: "18:00" },
  },
  {
    id: "lk-colombo",
    country: "Sri Lanka",
    countryCode: "LK",
    city: "Colombo",
    timeZone: "Asia/Colombo",
    schedule: { days: monFri, start: "08:30", end: "17:00" },
  },
  {
    id: "za-johannesburg",
    country: "South Africa",
    countryCode: "ZA",
    city: "Johannesburg",
    timeZone: "Africa/Johannesburg",
    schedule: { days: monFri, start: "08:00", end: "17:00" },
  },
  {
    id: "ae-dubai",
    country: "UAE",
    countryCode: "AE",
    city: "Dubai",
    timeZone: "Asia/Dubai",
    schedule: { days: monFri, start: "09:00", end: "18:00" },
  },
  {
    id: "sa-riyadh",
    country: "Saudi Arabia",
    countryCode: "SA",
    city: "Riyadh",
    timeZone: "Asia/Riyadh",
    schedule: { days: sunThu, start: "09:00", end: "17:00" },
  },
];

export function defaultState(): AppState {
  return {
    version: 1,
    markets: DEFAULT_MARKETS.map((m) => ({
      ...m,
      schedule: { ...m.schedule, days: [...m.schedule.days] },
    })),
    leads: [],
    settings: {
      use24h: false,
      homeMarketId: "in-ahmedabad",
      setupDone: false,
      barCollapsedDefault: false,
    },
    reminders: [],
    siteOverrides: [],
  };
}

/** Catalog used when adding a place. IANA zones, sensible default weeks. */
export const PLACE_CATALOG: Omit<Market, "id" | "isHome">[] = [
  { country: "India", countryCode: "IN", city: "Ahmedabad", timeZone: "Asia/Kolkata", schedule: { days: monFri, start: "09:30", end: "18:30" } },
  { country: "India", countryCode: "IN", city: "Mumbai", timeZone: "Asia/Kolkata", schedule: { days: monFri, start: "09:30", end: "18:30" } },
  { country: "India", countryCode: "IN", city: "Delhi", timeZone: "Asia/Kolkata", schedule: { days: monFri, start: "09:30", end: "18:30" } },
  { country: "USA", countryCode: "US", city: "New York", timeZone: "America/New_York", schedule: { days: monFri, start: "09:00", end: "17:00" } },
  { country: "USA", countryCode: "US", city: "Chicago", timeZone: "America/Chicago", schedule: { days: monFri, start: "09:00", end: "17:00" } },
  { country: "USA", countryCode: "US", city: "Los Angeles", timeZone: "America/Los_Angeles", schedule: { days: monFri, start: "09:00", end: "17:00" } },
  { country: "Brazil", countryCode: "BR", city: "São Paulo", timeZone: "America/Sao_Paulo", schedule: { days: monFri, start: "09:00", end: "18:00" } },
  { country: "Brazil", countryCode: "BR", city: "Rio de Janeiro", timeZone: "America/Sao_Paulo", schedule: { days: monFri, start: "09:00", end: "18:00" } },
  { country: "Sri Lanka", countryCode: "LK", city: "Colombo", timeZone: "Asia/Colombo", schedule: { days: monFri, start: "08:30", end: "17:00" } },
  { country: "South Africa", countryCode: "ZA", city: "Johannesburg", timeZone: "Africa/Johannesburg", schedule: { days: monFri, start: "08:00", end: "17:00" } },
  { country: "South Africa", countryCode: "ZA", city: "Cape Town", timeZone: "Africa/Johannesburg", schedule: { days: monFri, start: "08:00", end: "17:00" } },
  { country: "UAE", countryCode: "AE", city: "Dubai", timeZone: "Asia/Dubai", schedule: { days: monFri, start: "09:00", end: "18:00" } },
  { country: "UAE", countryCode: "AE", city: "Abu Dhabi", timeZone: "Asia/Dubai", schedule: { days: monFri, start: "09:00", end: "18:00" } },
  { country: "Saudi Arabia", countryCode: "SA", city: "Riyadh", timeZone: "Asia/Riyadh", schedule: { days: sunThu, start: "09:00", end: "17:00" } },
  { country: "United Kingdom", countryCode: "GB", city: "London", timeZone: "Europe/London", schedule: { days: monFri, start: "09:00", end: "17:30" } },
  { country: "Germany", countryCode: "DE", city: "Frankfurt", timeZone: "Europe/Berlin", schedule: { days: monFri, start: "09:00", end: "17:30" } },
  { country: "Singapore", countryCode: "SG", city: "Singapore", timeZone: "Asia/Singapore", schedule: { days: monFri, start: "09:00", end: "18:00" } },
  { country: "China", countryCode: "CN", city: "Shanghai", timeZone: "Asia/Shanghai", schedule: { days: monFri, start: "09:00", end: "18:00" } },
  { country: "Japan", countryCode: "JP", city: "Tokyo", timeZone: "Asia/Tokyo", schedule: { days: monFri, start: "09:00", end: "18:00" } },
  { country: "Australia", countryCode: "AU", city: "Sydney", timeZone: "Australia/Sydney", schedule: { days: monFri, start: "09:00", end: "17:00" } },
  { country: "Canada", countryCode: "CA", city: "Toronto", timeZone: "America/Toronto", schedule: { days: monFri, start: "09:00", end: "17:00" } },
  { country: "Mexico", countryCode: "MX", city: "Mexico City", timeZone: "America/Mexico_City", schedule: { days: monFri, start: "09:00", end: "18:00" } },
  { country: "Nigeria", countryCode: "NG", city: "Lagos", timeZone: "Africa/Lagos", schedule: { days: monFri, start: "08:00", end: "17:00" } },
  { country: "Kenya", countryCode: "KE", city: "Nairobi", timeZone: "Africa/Nairobi", schedule: { days: monFri, start: "08:00", end: "17:00" } },
  { country: "Egypt", countryCode: "EG", city: "Cairo", timeZone: "Africa/Cairo", schedule: { days: [0, 1, 2, 3, 4], start: "09:00", end: "17:00" } },
  { country: "Turkey", countryCode: "TR", city: "Istanbul", timeZone: "Europe/Istanbul", schedule: { days: monFri, start: "09:00", end: "18:00" } },
  { country: "Bangladesh", countryCode: "BD", city: "Dhaka", timeZone: "Asia/Dhaka", schedule: { days: [0, 1, 2, 3, 4], start: "09:00", end: "17:00" } },
  { country: "Pakistan", countryCode: "PK", city: "Karachi", timeZone: "Asia/Karachi", schedule: { days: monFri, start: "09:00", end: "17:00" } },
  { country: "Indonesia", countryCode: "ID", city: "Jakarta", timeZone: "Asia/Jakarta", schedule: { days: monFri, start: "09:00", end: "17:00" } },
  { country: "Vietnam", countryCode: "VN", city: "Ho Chi Minh City", timeZone: "Asia/Ho_Chi_Minh", schedule: { days: monFri, start: "08:00", end: "17:00" } },
  { country: "Thailand", countryCode: "TH", city: "Bangkok", timeZone: "Asia/Bangkok", schedule: { days: monFri, start: "08:30", end: "17:30" } },
  { country: "South Korea", countryCode: "KR", city: "Seoul", timeZone: "Asia/Seoul", schedule: { days: monFri, start: "09:00", end: "18:00" } },
  { country: "France", countryCode: "FR", city: "Paris", timeZone: "Europe/Paris", schedule: { days: monFri, start: "09:00", end: "18:00" } },
  { country: "Netherlands", countryCode: "NL", city: "Amsterdam", timeZone: "Europe/Amsterdam", schedule: { days: monFri, start: "09:00", end: "17:30" } },
  { country: "Italy", countryCode: "IT", city: "Rome", timeZone: "Europe/Rome", schedule: { days: monFri, start: "09:00", end: "18:00" } },
  { country: "Spain", countryCode: "ES", city: "Madrid", timeZone: "Europe/Madrid", schedule: { days: monFri, start: "09:00", end: "18:00" } },
  { country: "Portugal", countryCode: "PT", city: "Lisbon", timeZone: "Europe/Lisbon", schedule: { days: monFri, start: "09:00", end: "18:00" } },
  { country: "Switzerland", countryCode: "CH", city: "Zurich", timeZone: "Europe/Zurich", schedule: { days: monFri, start: "08:00", end: "17:00" } },
  { country: "Qatar", countryCode: "QA", city: "Doha", timeZone: "Asia/Qatar", schedule: { days: sunThu, start: "08:00", end: "17:00" } },
  { country: "Kuwait", countryCode: "KW", city: "Kuwait City", timeZone: "Asia/Kuwait", schedule: { days: sunThu, start: "08:00", end: "16:00" } },
  { country: "Oman", countryCode: "OM", city: "Muscat", timeZone: "Asia/Muscat", schedule: { days: sunThu, start: "08:00", end: "17:00" } },
  { country: "Bahrain", countryCode: "BH", city: "Manama", timeZone: "Asia/Bahrain", schedule: { days: sunThu, start: "08:00", end: "17:00" } },
  { country: "Israel", countryCode: "IL", city: "Tel Aviv", timeZone: "Asia/Jerusalem", schedule: { days: [0, 1, 2, 3, 4], start: "09:00", end: "18:00" } },
  { country: "Argentina", countryCode: "AR", city: "Buenos Aires", timeZone: "America/Argentina/Buenos_Aires", schedule: { days: monFri, start: "09:00", end: "18:00" } },
  { country: "Chile", countryCode: "CL", city: "Santiago", timeZone: "America/Santiago", schedule: { days: monFri, start: "09:00", end: "18:00" } },
  { country: "Colombia", countryCode: "CO", city: "Bogotá", timeZone: "America/Bogota", schedule: { days: monFri, start: "08:00", end: "17:00" } },
  { country: "New Zealand", countryCode: "NZ", city: "Auckland", timeZone: "Pacific/Auckland", schedule: { days: monFri, start: "09:00", end: "17:00" } },
  { country: "Hong Kong", countryCode: "HK", city: "Hong Kong", timeZone: "Asia/Hong_Kong", schedule: { days: monFri, start: "09:00", end: "18:00" } },
  { country: "Malaysia", countryCode: "MY", city: "Kuala Lumpur", timeZone: "Asia/Kuala_Lumpur", schedule: { days: monFri, start: "09:00", end: "18:00" } },
  { country: "Philippines", countryCode: "PH", city: "Manila", timeZone: "Asia/Manila", schedule: { days: monFri, start: "09:00", end: "18:00" } },
];

export function marketFromCountryCode(code: string): Omit<Market, "id" | "isHome"> | null {
  const upper = code.toUpperCase();
  return PLACE_CATALOG.find((p) => p.countryCode === upper) ?? null;
}
