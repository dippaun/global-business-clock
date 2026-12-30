import { defaultState } from "./defaults";
import type { AppState, SyncPayload } from "./types";

/** Namespaced so this app never reads or clears another project's keys on a shared origin. */
export const STORAGE_KEY = "global-business-clock:state:v1";
export const SYNC_KEY = "global-business-clock:extension-sync:v1";

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as AppState;
    if (parsed?.version !== 1 || !Array.isArray(parsed.markets)) return defaultState();
    return {
      ...defaultState(),
      ...parsed,
      settings: { ...defaultState().settings, ...parsed.settings },
      leads: Array.isArray(parsed.leads) ? parsed.leads : [],
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
      siteOverrides: Array.isArray(parsed.siteOverrides) ? parsed.siteOverrides : [],
    };
  } catch {
    return defaultState();
  }
}

export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  const payload: SyncPayload = {
    version: 1,
    updatedAt: new Date().toISOString(),
    markets: state.markets,
    leads: state.leads,
    settings: state.settings,
    siteOverrides: state.siteOverrides,
    reminders: state.reminders,
  };
  localStorage.setItem(SYNC_KEY, JSON.stringify(payload));
  window.dispatchEvent(new CustomEvent("gbc-sync", { detail: payload }));
}

export function exportBackup(state: AppState): string {
  return JSON.stringify(
    {
      app: "Global Business Clock",
      exportedAt: new Date().toISOString(),
      state,
    },
    null,
    2,
  );
}

export function importBackup(raw: string): AppState {
  const parsed = JSON.parse(raw) as { state?: AppState } & AppState;
  const state = parsed.state ?? parsed;
  if (state?.version !== 1 || !Array.isArray(state.markets) || !Array.isArray(state.leads)) {
    throw new Error("This file is not a Global Business Clock backup.");
  }
  return {
    ...defaultState(),
    ...state,
    settings: { ...defaultState().settings, ...state.settings },
  };
}
