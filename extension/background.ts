import { defaultState } from "../src/shared/defaults";
import { decideReminders } from "../src/shared/reminders";
import type { ReminderRecord, SyncPayload } from "../src/shared/types";

const SYNC_KEY = "gbcSync";
const REMINDER_KEY = "gbcReminders";
const SESSION_KEY = "gbcSessionStart";

async function getSync(): Promise<SyncPayload> {
  const stored = await chrome.storage.local.get(SYNC_KEY);
  if (stored[SYNC_KEY]) return stored[SYNC_KEY] as SyncPayload;
  const fresh = defaultState();
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    markets: fresh.markets,
    leads: fresh.leads,
    settings: fresh.settings,
    siteOverrides: fresh.siteOverrides,
    reminders: [],
  };
}

async function tick(): Promise<void> {
  const sync = await getSync();
  const bag = await chrome.storage.local.get([REMINDER_KEY, SESSION_KEY]);
  const reminders = (bag[REMINDER_KEY] as ReminderRecord[] | undefined) ?? [];
  const sessionStart = bag[SESSION_KEY] ? new Date(bag[SESSION_KEY] as string) : new Date();
  const now = new Date();
  const decisions = decideReminders(sync.markets, sync.leads, reminders, now, sessionStart);
  if (!decisions.length) return;

  for (const decision of decisions) {
    reminders.push({
      key: decision.key,
      marketId: decision.market.id,
      leadIds: decision.leads.map((l) => l.id),
      firedAt: now.toISOString(),
      missed: decision.kind === "missed",
      acknowledged: false,
    });
    const title =
      decision.kind === "missed"
        ? `${decision.market.country} opened while you were away`
        : `${decision.market.country} working hours started`;
    await chrome.notifications.create(decision.key, {
      type: "basic",
      iconUrl: "icon-128.png",
      title,
      message: decision.leads.map((l) => `${l.name}: ${l.action}`).join(" · "),
      priority: 2,
    });
  }
  await chrome.storage.local.set({ [REMINDER_KEY]: reminders });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create("gbc-tick", { periodInMinutes: 1 });
  chrome.storage.local.set({ [SESSION_KEY]: new Date().toISOString() });
});

chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.create("gbc-tick", { periodInMinutes: 1 });
  chrome.storage.local.set({ [SESSION_KEY]: new Date().toISOString() });
  void tick();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "gbc-tick") void tick();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "gbc-sync" && message.payload) {
    chrome.storage.local.set({ [SYNC_KEY]: message.payload }).then(() => {
      void tick();
      sendResponse({ ok: true });
    });
    return true;
  }
  if (message?.type === "gbc-get") {
    Promise.all([getSync(), chrome.storage.local.get(["gbcSites", "gbcUi"])]).then(([sync, extra]) => {
      sendResponse({ sync, sites: extra.gbcSites ?? {}, ui: extra.gbcUi ?? {} });
    });
    return true;
  }
  if (message?.type === "gbc-site" && message.host) {
    chrome.storage.local.get("gbcSites").then((bag) => {
      const sites = (bag.gbcSites ?? {}) as Record<string, unknown>;
      sites[message.host] = message.record;
      chrome.storage.local.set({ gbcSites: sites }).then(() => sendResponse({ ok: true }));
    });
    return true;
  }
  if (message?.type === "gbc-ui") {
    chrome.storage.local.set({ gbcUi: message.ui }).then(() => sendResponse({ ok: true }));
    return true;
  }
  return false;
});

void tick();
