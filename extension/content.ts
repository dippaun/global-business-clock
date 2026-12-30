import { marketFromCountryCode } from "../src/shared/defaults";
import {
  applyContactText,
  detectCountry,
  extractPageSignals,
  sameSiteContactUrls,
  textWithoutForms,
} from "../src/shared/detect";
import { diffLabel, isOpen, nextOpenAfter, overlapWithHome } from "../src/shared/hours";
import { countryByCode } from "../src/shared/countries";
import { formatClock } from "../src/shared/time";
import type { DetectionResult, Market, SyncPayload } from "../src/shared/types";
import { isTrustedAppUrl } from "../src/shared/app-path";
import { SYNC_KEY } from "../src/shared/storage";

declare const __GBC_TEST_ORIGINS__: string[] | undefined;
const TEST_ORIGINS: string[] = typeof __GBC_TEST_ORIGINS__ === "undefined" ? [] : __GBC_TEST_ORIGINS__;

function onTrustedAppPage(): boolean {
  return document.documentElement.dataset.gbcApp === "1" && isTrustedAppUrl(location.href, TEST_ORIGINS);
}

const HOST_ID = "gbc-extension-host";

interface SiteRecord {
  countryCode: string | null;
  basis: string;
  confidence: DetectionResult["confidence"];
  corrected?: boolean;
}

interface UiState {
  collapsed?: boolean;
  hidden?: boolean;
}

let sync: SyncPayload | null = null;
let detection: DetectionResult | null = null;
let site: SiteRecord | null = null;
let ui: UiState = {};
let expanded = false;
let correcting = false;
let barHeight = 46;
const shifted = new Map<HTMLElement, string>();

function homeMarket(): Market | undefined {
  return sync?.markets.find((m) => m.isHome) ?? sync?.markets[0];
}

function marketFor(code: string | null): Market | null {
  if (!code || !sync) return null;
  const existing = sync.markets.find((m) => m.countryCode === code);
  if (existing) return existing;
  const place = marketFromCountryCode(code);
  const def = countryByCode(code);
  if (!place && !def) return null;
  return {
    id: `detected-${code}`,
    country: place?.country ?? def!.name,
    countryCode: code,
    city: place?.city ?? def!.city,
    timeZone: place?.timeZone ?? def!.timeZone,
    schedule: place?.schedule ?? { days: [1, 2, 3, 4, 5], start: "09:00", end: "17:00" },
  };
}

function hostName(): string {
  return location.hostname;
}

async function loadState(): Promise<void> {
  const response = await chrome.runtime.sendMessage({ type: "gbc-get" });
  sync = response?.sync ?? null;
  ui = response?.ui ?? {};
  const sites = (response?.sites ?? {}) as Record<string, SiteRecord>;
  site = sites[hostName()] ?? null;
}

function saveSite(record: SiteRecord): void {
  site = record;
  void chrome.runtime.sendMessage({ type: "gbc-site", host: hostName(), record });
}

function saveUi(): void {
  void chrome.runtime.sendMessage({ type: "gbc-ui", ui });
}

function maybeSyncApp(): void {
  if (!onTrustedAppPage()) return;
  const push = () => {
    try {
      const raw = localStorage.getItem(SYNC_KEY);
      if (!raw) return;
      void chrome.runtime.sendMessage({ type: "gbc-sync", payload: JSON.parse(raw) });
    } catch {
      /* ignore */
    }
  };
  push();
  window.addEventListener("gbc-sync", push);
  window.addEventListener("storage", (event) => {
    // localStorage is shared across dippaun.github.io. Ignore writes from other paths.
    if (event.key !== SYNC_KEY) return;
    if (!isTrustedAppUrl(event.url, TEST_ORIGINS)) return;
    push();
  });
}

function ensureHost(): ShadowRoot {
  let host = document.getElementById(HOST_ID);
  if (!host) {
    host = document.createElement("div");
    host.id = HOST_ID;
    host.style.all = "initial";
    document.documentElement.appendChild(host);
  }
  return host.shadowRoot ?? host.attachShadow({ mode: "open" });
}

function applyPush(height: number): void {
  barHeight = height;
  document.documentElement.style.setProperty("padding-top", `${height}px`, "important");
  offsetFixed(height);
}

function clearPush(): void {
  document.documentElement.style.removeProperty("padding-top");
  for (const [el, prev] of shifted) {
    el.style.top = prev;
  }
  shifted.clear();
}

function offsetFixed(height: number): void {
  const nodes = document.body ? document.body.querySelectorAll<HTMLElement>("*") : [];
  const limit = Math.min(nodes.length, 2500);
  for (let i = 0; i < limit; i++) {
    const el = nodes[i];
    if (el.id === HOST_ID) continue;
    if (shifted.has(el)) continue;
    const style = getComputedStyle(el);
    if (style.position !== "fixed" && style.position !== "sticky") continue;
    const top = parseFloat(style.top);
    if (Number.isNaN(top) || top > 8) continue;
    shifted.set(el, el.style.top);
  }
  for (const [el, prev] of shifted) {
    const base = parseFloat(prev || "0") || 0;
    el.style.setProperty("top", `${base + height}px`, "important");
  }
}

function verdict(market: Market, home: Market, now: Date, use24h: boolean): string {
  const open = isOpen(now, market);
  const overlap = overlapWithHome(now, market, home);
  if (open && overlap.homeOpen) return "In working hours, and India is too";
  if (open && !overlap.homeOpen) return "In working hours now; India is outside its hours";
  const next = nextOpenAfter(now, market);
  const when = formatClock(next, market.timeZone, use24h);
  const indiaWhen = formatClock(next, home.timeZone, use24h);
  return `Closed now. Next opens ${when} local (${indiaWhen} India)`;
}

function render(): void {
  if (onTrustedAppPage()) return;
  if (ui.hidden) {
    clearPush();
    document.getElementById(HOST_ID)?.remove();
    return;
  }
  const shadow = ensureHost();
  const now = new Date();
  const home = homeMarket();
  const use24h = sync?.settings.use24h ?? false;
  const code = site?.corrected ? site.countryCode : detection?.countryCode ?? site?.countryCode ?? null;
  const basis = site?.corrected ? "corrected for this site" : detection?.basis ?? site?.basis ?? "Checking this page";
  const confidence = site?.corrected ? "certain" : detection?.confidence ?? site?.confidence ?? "none";
  const market = marketFor(code);
  const collapsed = !!ui.collapsed;

  const others =
    expanded && sync
      ? `<div class="others">${sync.markets
          .map((m) => {
            const open = isOpen(now, m);
            return `<span>${m.country} ${formatClock(now, m.timeZone, use24h)} ${open ? "Open" : "Closed"}</span>`;
          })
          .join("")}</div>`
      : "";

  const picker = correcting
    ? `<form class="pick" id="gbc-pick">
        <select id="gbc-country">${(sync?.markets ?? [])
          .map((m) => `<option value="${m.countryCode}">${m.country}</option>`)
          .join("")}</select>
        <button type="submit">Save for this site</button>
      </form>`
    : "";

  let main = "Market not set";
  if (market && home) {
    const diff = diffLabel(now, home.timeZone, market.timeZone);
    main = `${market.country} ${formatClock(now, market.timeZone, use24h)} · India ${formatClock(now, home.timeZone, use24h)} · ${diff} · ${verdict(market, home, now, use24h)}`;
  } else if (!code) {
    main = "Market not set — country could not be confirmed from this page";
  }

  shadow.innerHTML = `<style>
    :host { all: initial; }
    .bar {
      position: fixed; top: 0; left: 0; right: 0; z-index: 2147483646;
      background: #071428; color: #f4f7fb; border-bottom: 2px solid #f0a202;
      font: 12px/1.35 "Segoe UI", sans-serif; padding: 6px 10px;
      box-sizing: border-box; width: 100%;
    }
    .row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .main { flex: 1 1 280px; min-width: 0; }
    b { color: #f0a202; }
    .muted { color: #9db0c9; }
    .warn { color: #ffbf3c; }
    button, select { font: inherit; background: #102444; color: #f4f7fb; border: 1px solid #2a446c; border-radius: 999px; padding: 2px 8px; white-space: nowrap; }
    .others { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 4px; color: #d5e2f2; }
    .pick { display: flex; gap: 6px; }
  </style>
  <div class="bar" id="bar">
    <div class="row">
      <b>GB Clock</b>
      <span class="main">${main}</span>
      ${collapsed ? "" : `<span class="muted">${basis}${confidence === "uncertain" ? " · uncertain" : ""}</span>`}
      ${collapsed ? "" : `<button id="gbc-more">${expanded ? "Hide markets" : "Other markets"}</button>`}
      ${collapsed ? "" : `<button id="gbc-fix">Correct</button>`}
      <button id="gbc-collapse">${collapsed ? "Expand" : "Collapse"}</button>
      <button id="gbc-hide">Hide</button>
    </div>
    ${confidence === "uncertain" && detection?.uncertainReason && !collapsed ? `<div class="warn">${detection.uncertainReason}</div>` : ""}
    ${picker}
    ${collapsed ? "" : others}
  </div>`;

  const bar = shadow.getElementById("bar");
  const height = Math.ceil(bar?.getBoundingClientRect().height || 46);
  applyPush(height);

  shadow.getElementById("gbc-more")?.addEventListener("click", () => {
    expanded = !expanded;
    render();
  });
  shadow.getElementById("gbc-collapse")?.addEventListener("click", () => {
    ui.collapsed = !ui.collapsed;
    saveUi();
    render();
  });
  shadow.getElementById("gbc-hide")?.addEventListener("click", () => {
    ui.hidden = true;
    saveUi();
    render();
  });
  shadow.getElementById("gbc-fix")?.addEventListener("click", () => {
    correcting = !correcting;
    render();
  });
  shadow.getElementById("gbc-pick")?.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const select = shadow.getElementById("gbc-country") as HTMLSelectElement | null;
    if (!select) return;
    saveSite({
      countryCode: select.value,
      basis: "corrected for this site",
      confidence: "certain",
      corrected: true,
    });
    correcting = false;
    render();
  });
}

async function fetchContactIfNeeded(signals: ReturnType<typeof extractPageSignals>): Promise<ReturnType<typeof extractPageSignals>> {
  const first = detectCountry(signals);
  const hasAddress = signals.addressLikeFooter || signals.jsonLdCountries.length > 0;
  if (hasAddress && first.confidence !== "none") return signals;
  const urls = sameSiteContactUrls(location.href, document).slice(0, 2);
  for (const url of urls) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3500);
      const res = await fetch(url, { credentials: "same-origin", signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) continue;
      const html = (await res.text()).slice(0, 180000);
      const doc = new DOMParser().parseFromString(html, "text/html");
      const text = textWithoutForms(doc.body ?? doc.documentElement);
      if (text.length > 40) return applyContactText(signals, text);
    } catch {
      /* next candidate */
    }
  }
  return signals;
}

async function runDetection(): Promise<void> {
  if (site?.corrected) {
    render();
    return;
  }
  let signals = extractPageSignals(document, location.href);
  detection = detectCountry(signals);
  render();
  if (!signals.addressLikeFooter && detection.confidence !== "certain") {
    signals = await fetchContactIfNeeded(signals);
    detection = detectCountry(signals);
  }
  if (detection.countryCode || detection.confidence === "none") {
    saveSite({
      countryCode: detection.countryCode,
      basis: detection.basis,
      confidence: detection.confidence,
    });
  }
  render();
}

function watchLateFooter(): void {
  let timer = 0;
  const obs = new MutationObserver(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (site?.corrected) return;
      const signals = extractPageSignals(document, location.href);
      if (!signals.footerText) return;
      const next = detectCountry(signals);
      if (next.countryCode !== detection?.countryCode || next.basis !== detection?.basis) {
        detection = next;
        saveSite({ countryCode: next.countryCode, basis: next.basis, confidence: next.confidence });
        render();
      }
      offsetFixed(barHeight);
    }, 500);
  });
  obs.observe(document.documentElement, { childList: true, subtree: true });
  window.setTimeout(() => obs.disconnect(), 12000);
}

async function boot(): Promise<void> {
  maybeSyncApp();
  if (onTrustedAppPage()) return;
  await loadState();
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !changes.gbcUi) return;
    ui = (changes.gbcUi.newValue as UiState) ?? {};
    render();
  });
  if (ui.hidden) {
    render();
    return;
  }
  render();
  await runDetection();
  watchLateFooter();
  window.setInterval(() => render(), 15000);
}

void boot();
