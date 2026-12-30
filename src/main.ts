import "./styles.css";
import { PLACE_CATALOG } from "./shared/defaults";
import { diffLabel, isOpen, statusAt } from "./shared/hours";
import { convertInstant, planMeeting } from "./shared/meetings";
import { decideReminders, todaysTodos } from "./shared/reminders";
import { exportBackup, importBackup, loadState, saveState } from "./shared/storage";
import { formatClock, formatDateLong, WEEKDAY_LABELS, zonedWallTimeToUtc } from "./shared/time";
import type { AppState, Lead, Market, Weekday } from "./shared/types";

const SESSION_START = new Date();
let state: AppState = loadState();
function routeFromHash(): string {
  return location.hash.replace(/^#\/?/, "") || "clocks";
}

let route = routeFromHash();
let noteWindow: Window | null = null;
let fallbackNote = false;
let plannerDate = "";
let plannerIds: string[] = [];
let converterSource = "";
let converterWhen = "";

const app = document.querySelector<HTMLDivElement>("#app")!;

function home(): Market {
  return state.markets.find((m) => m.id === state.settings.homeMarketId) ?? state.markets[0];
}

function uid(): string {
  return crypto.randomUUID();
}

function esc(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function flag(code: string): string {
  const cc = code.toUpperCase();
  if (!/^[A-Z]{2}$/.test(cc)) return "🏳️";
  return String.fromCodePoint(...[...cc].map((ch) => 127397 + ch.charCodeAt(0)));
}

function persist(): void {
  saveState(state);
}

function setRoute(next: string): void {
  route = next;
  location.hash = next;
  render();
}

function notify(title: string, body: string): void {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  try {
    new Notification(title, { body, icon: `${import.meta.env.BASE_URL}icon-192.png` });
  } catch {
    /* some browsers require a service worker notification */
  }
}

function tickReminders(): void {
  const now = new Date();
  const decisions = decideReminders(state.markets, state.leads, state.reminders, now, SESSION_START);
  if (!decisions.length) return;
  for (const decision of decisions) {
    state.reminders.push({
      key: decision.key,
      marketId: decision.market.id,
      leadIds: decision.leads.map((l) => l.id),
      firedAt: now.toISOString(),
      missed: decision.kind === "missed",
      acknowledged: false,
    });
    const names = decision.leads.map((l) => l.name).join(", ");
    const title =
      decision.kind === "missed"
        ? `${decision.market.country} opened while the app was closed`
        : `${decision.market.country} is open — today's leads`;
    notify(title, names);
  }
  persist();
}

function acknowledge(key: string): void {
  const rec = state.reminders.find((r) => r.key === key);
  if (rec) rec.acknowledged = true;
  persist();
  render();
}

async function openStickyNote(): Promise<string> {
  const pip = (window as Window & { documentPictureInPicture?: { requestWindow: (opts?: { width: number; height: number }) => Promise<Window> } }).documentPictureInPicture;
  if (pip?.requestWindow) {
    try {
      noteWindow = await pip.requestWindow({ width: 360, height: 480 });
      paintNote(noteWindow);
      return "Picture-in-Picture note opened. It stays above other windows while this browser supports it.";
    } catch {
      /* fall through */
    }
  }
  const popup = window.open("", "gbc-note", "width=380,height=520");
  if (popup) {
    noteWindow = popup;
    paintNote(popup);
    return "This browser did not keep a Picture-in-Picture note, so a small popup was opened. It may sit behind other windows.";
  }
  fallbackNote = true;
  return "The browser blocked both Picture-in-Picture and the popup. A note panel is shown inside this page instead.";
}

function noteHtml(now: Date): string {
  const h = home();
  const rows = state.markets
    .map((m) => {
      const open = isOpen(now, m);
      return `<div class="n-row"><b>${esc(m.country)}</b> ${esc(formatClock(now, m.timeZone, state.settings.use24h))} <span>${open ? "Open" : "Closed"}</span></div>`;
    })
    .join("");
  const todos = todaysTodos(state.markets, state.leads, now)
    .flatMap((row) => row.leads.map((lead) => `<li>${esc(lead.name)} — ${esc(lead.action)} (${esc(row.market.country)})</li>`))
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    body{margin:0;font:13px/1.4 Segoe UI,sans-serif;background:#071428;color:#f4f7fb;padding:10px}
    h1{font-size:14px;margin:0 0 8px;color:#f0a202}
    .n-row{display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-bottom:1px solid #1c3358}
    span{color:#9db0c9} ul{padding-left:16px}
  </style></head><body>
    <h1>Global Business Clock</h1>
    <div>India ${esc(formatClock(now, h.timeZone, state.settings.use24h))}</div>
    ${rows}
    <h1 style="margin-top:10px">Due now</h1>
    <ul>${todos || "<li>No open-market leads due</li>"}</ul>
  </body></html>`;
}

function paintNote(win: Window): void {
  win.document.open();
  win.document.write(noteHtml(new Date()));
  win.document.close();
}

function refreshNote(): void {
  if (noteWindow && !noteWindow.closed) paintNote(noteWindow);
}

function renderStrip(now: Date): string {
  const h = home();
  return `<div class="app-top"><div class="market-strip">
    <div class="chip ${isOpen(now, h) ? "open" : "closed"}">
      <strong>${flag(h.countryCode)} India · ${esc(h.city)}</strong>
      <span>${esc(formatClock(now, h.timeZone, state.settings.use24h))} IST</span>
      <div class="st">${isOpen(now, h) ? "Working hours" : "Closed"}</div>
    </div>
    ${state.markets
      .filter((m) => !m.isHome)
      .map((m) => {
        const open = isOpen(now, m);
        return `<div class="chip ${open ? "open" : "closed"}">
          <strong>${flag(m.countryCode)} ${esc(m.country)}</strong>
          <span>${esc(formatClock(now, m.timeZone, state.settings.use24h))} · ${esc(diffLabel(now, h.timeZone, m.timeZone))}</span>
          <div class="st">${open ? "Working hours" : "Closed"}</div>
        </div>`;
      })
      .join("")}
  </div></div>`;
}

function reminderBanners(): string {
  const pending = state.reminders.filter((r) => !r.acknowledged);
  if (!pending.length) return "";
  return pending
    .map((r) => {
      const market = state.markets.find((m) => m.id === r.marketId);
      const leads = state.leads.filter((l) => r.leadIds.includes(l.id) && l.status === "open");
      if (!market || !leads.length) return "";
      return `<div class="banner">
        <b>${r.missed ? "Missed reminder" : "Market open"}: ${esc(market.country)}</b>
        <div class="muted">${r.missed ? "Working hours started while this app was closed." : "Working hours have started."} Due: ${leads
          .map((l) => esc(l.name))
          .join(", ")}</div>
        <div class="row" style="margin-top:8px">
          <button class="btn primary" data-ack="${esc(r.key)}">Show today's to-dos</button>
        </div>
      </div>`;
    })
    .join("");
}

function renderClocks(now: Date): string {
  const h = home();
  const todos = todaysTodos(state.markets, state.leads, now);
  return `
    ${reminderBanners()}
    ${
      todos.length
        ? `<section class="panel"><h2>Today's to-dos</h2>
          ${todos
            .map(
              (row) => `<div class="card" style="margin-bottom:8px">
                <b>${esc(row.market.country)} is in working hours</b>
                ${row.leads
                  .map(
                    (lead) => `<div class="todo">
                      <b>${esc(lead.name)}</b> · ${esc(lead.company)}
                      <div>${esc(lead.action)}</div>
                      <div class="row" style="margin-top:6px">
                        <button class="btn primary" data-done="${lead.id}">Done</button>
                        <button class="btn" data-snooze="${lead.id}">Snooze 1 hour</button>
                      </div>
                    </div>`,
                  )
                  .join("")}
              </div>`,
            )
            .join("")}</section>`
        : ""
    }
    <div class="row" style="justify-content:space-between;margin:8px 0 12px">
      <div>
        <h2 style="margin:0">My business world clock</h2>
        <div class="muted">Live time across your markets. Difference is from India.</div>
      </div>
      <button class="btn" data-route="settings">Manage</button>
    </div>
    <div class="grid">
      ${state.markets
        .map((m) => {
          const st = statusAt(now, m.timeZone, m.schedule);
          return `<article class="card">
            <div class="row" style="justify-content:space-between">
              <b>${flag(m.countryCode)} ${esc(m.country)}</b>
              <span class="badge ${st.open ? "open" : "closed"}">${st.open ? "Working hours" : "Closed"}</span>
            </div>
            <div class="muted">${esc(m.city)} · ${esc(m.timeZone)}</div>
            <div class="time">${esc(formatClock(now, m.timeZone, state.settings.use24h))}</div>
            <div class="muted">${esc(formatDateLong(now, m.timeZone))}</div>
            <div style="margin-top:8px">${m.isHome ? "Home market" : `From India: ${esc(diffLabel(now, h.timeZone, m.timeZone))}`}</div>
            <div class="small muted">${esc(st.reason)} · ${esc(m.schedule.start)}–${esc(m.schedule.end)}</div>
          </article>`;
        })
        .join("")}
    </div>
    ${fallbackNote ? `<aside class="card note-fallback"><b>Desk note</b><div class="muted">Shown here because the browser blocked a separate window.</div>${state.markets
      .map((m) => `<div>${esc(m.country)} ${esc(formatClock(now, m.timeZone, state.settings.use24h))}</div>`)
      .join("")}<button class="btn" id="close-fallback">Close note</button></aside>` : ""}
  `;
}

function renderLeads(): string {
  const markets = state.markets.filter((m) => !m.isHome);
  return `
    <section class="card">
      <h2>Add a lead</h2>
      <p class="muted">Leads stay in this browser only. Nothing is uploaded.</p>
      <form id="lead-form" class="stack">
        <label>Name <input name="name" required maxlength="80" /></label>
        <label>Company <input name="company" required maxlength="80" /></label>
        <label>Market
          <select name="marketId" required>
            ${markets.map((m) => `<option value="${m.id}">${esc(m.country)} · ${esc(m.city)}</option>`).join("")}
          </select>
        </label>
        <label>What to do <input name="action" required maxlength="140" /></label>
        <label>Date (optional) <input name="date" type="date" /></label>
        <label>Notes <textarea name="notes" maxlength="500"></textarea></label>
        <button class="btn primary" type="submit">Save lead</button>
      </form>
    </section>
    <section class="panel stack">
      <h2>Leads</h2>
      ${
        state.leads.length === 0
          ? `<p class="muted">No leads yet. Add a real lead when you have one. This app does not invent sample customers.</p>`
          : state.leads
              .slice()
              .reverse()
              .map((lead) => {
                const market = state.markets.find((m) => m.id === lead.marketId);
                return `<article class="card">
                  <div class="row" style="justify-content:space-between">
                    <b>${esc(lead.name)}</b>
                    <span class="badge ${lead.status === "done" ? "closed" : "warn"}">${esc(lead.status)}</span>
                  </div>
                  <div>${esc(lead.company)} · ${esc(market?.country ?? "Unknown market")}</div>
                  <div>${esc(lead.action)}</div>
                  <div class="muted small">${lead.date ? `Date ${esc(lead.date)}` : "No date"} ${lead.notes ? "· " + esc(lead.notes) : ""}</div>
                  <div class="row" style="margin-top:8px">
                    ${lead.status === "open" ? `<button class="btn primary" data-done="${lead.id}">Done</button>
                    <button class="btn" data-snooze="${lead.id}">Snooze 1 hour</button>` : `<button class="btn" data-reopen="${lead.id}">Reopen</button>`}
                    <button class="btn danger" data-del="${lead.id}">Delete</button>
                  </div>
                </article>`;
              })
              .join("")
      }
    </section>
  `;
}

function renderPlanner(now: Date): string {
  const h = home();
  if (!plannerDate) {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: h.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
    plannerDate = parts;
  }
  if (!plannerIds.length) plannerIds = state.markets.map((m) => m.id);
  const [y, m, d] = plannerDate.split("-").map(Number);
  const instant = zonedWallTimeToUtc(y, m, d, 12, 0, home().timeZone);
  const selected = state.markets.filter((mk) => plannerIds.includes(mk.id));
  const plan = planMeeting(instant, selected, h, state.settings.use24h);
  return `
    <section class="card stack">
      <h2>Meeting planner</h2>
      <p class="muted">Shared slots are computed from each market's working hours and IANA time zone. A suggested time is shown only when every selected market is inside working hours.</p>
      <label>Date in India <input id="planner-date" type="date" value="${esc(plannerDate)}" /></label>
      <div class="days">
        ${state.markets
          .map(
            (mk) =>
              `<button type="button" class="${plannerIds.includes(mk.id) ? "on" : ""}" data-plan="${mk.id}">${esc(mk.country)}</button>`,
          )
          .join("")}
      </div>
      <div class="banner" style="background:${plan.hasShared ? "#0d2a1c" : "#3a2208"}">
        <b>${esc(plan.message)}</b>
        ${
          plan.hasShared
            ? plan.shared.map((s) => `<div>${esc(s.labelHome)} IST</div>`).join("")
            : `<div>${esc(plan.leastBadNote ?? "")}</div>
               ${plan.leastBad ? `<div>Least-bad hour: <b>${esc(plan.leastBad.labelHome)} IST</b></div>` : ""}`
        }
      </div>
    </section>
  `;
}

function renderConverter(now: Date): string {
  if (!converterSource) converterSource = home().timeZone;
  if (!converterWhen) {
    const p = new Intl.DateTimeFormat("en-CA", {
      timeZone: converterSource,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(now);
    const get = (t: string) => p.find((x) => x.type === t)?.value ?? "00";
    converterWhen = `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
  }
  const [datePart, timePart] = converterWhen.split("T");
  const [y, mo, d] = datePart.split("-").map(Number);
  const [hh, mm] = (timePart || "12:00").split(":").map(Number);
  let instant = now;
  try {
    instant = zonedWallTimeToUtc(y, mo, d, hh, mm, converterSource);
  } catch {
    instant = now;
  }
  const rows = convertInstant(instant, state.markets, state.settings.use24h);
  return `
    <section class="card stack">
      <h2>Time converter</h2>
      <label>Source zone
        <select id="conv-zone">
          ${state.markets.map((mk) => `<option value="${esc(mk.timeZone)}" ${mk.timeZone === converterSource ? "selected" : ""}>${esc(mk.country)} · ${esc(mk.city)}</option>`).join("")}
        </select>
      </label>
      <label>Local date and time <input id="conv-when" type="datetime-local" value="${esc(converterWhen)}" /></label>
      <div class="stack">
        ${rows
          .map(
            (r) => `<div class="row" style="justify-content:space-between">
              <span>${flag(r.market.countryCode)} ${esc(r.market.country)} · ${esc(r.market.city)}</span>
              <b>${esc(r.time)}</b>
              <span class="badge ${r.open ? "open" : "closed"}">${r.open ? "Open" : "Closed"}</span>
            </div>
            <div class="muted small">${esc(r.date)}</div>`,
          )
          .join("")}
      </div>
    </section>
  `;
}

function renderExtension(): string {
  return `
    <section class="card stack">
      <h2>Browser extension</h2>
      <p>A web page cannot draw a bar on other websites. Install the companion extension to get a slim strip at the top of every page, below the address bar. It pushes the site down instead of covering it.</p>
      <p class="muted">The strip reads the open page in your browser to identify the country, giving most weight to a footer address. Page text is not sent anywhere and is not stored. Only the country result and its basis are kept. If the evidence is weak or lists several offices, the strip says uncertain. You can correct the country for that site.</p>
      <a class="btn primary" href="${import.meta.env.BASE_URL}extension.zip" download="global-business-clock-extension.zip">Download extension zip</a>
      <ol class="steps">
        <li>Download the zip and unzip it to a folder you will keep.</li>
        <li>Open Chrome or Edge and go to <b>chrome://extensions</b> or <b>edge://extensions</b>.</li>
        <li>Turn on Developer mode.</li>
        <li>Choose Load unpacked and select the unzipped folder.</li>
        <li>Open <b>https://dippaun.github.io/global-business-clock/</b> once after installing so markets and leads can sync to the extension. Leads stay on this device. To move leads from another copy of this app, export a backup there and import it here.</li>
      </ol>
      <p class="small muted">Permissions requested: storage, alarms, notifications, and access to pages so the strip can appear and country detection can run locally. No history, cookies, or clipboard access.</p>
    </section>
  `;
}

function renderSettings(): string {
  return `
    <section class="card stack">
      <h2>Markets and working hours</h2>
      <p class="muted">Defaults follow a usual business week for each country. Edit days and hours anytime.</p>
      ${state.markets
        .map(
          (m) => `<div class="card" data-market="${m.id}">
            <b>${flag(m.countryCode)} ${esc(m.country)} · ${esc(m.city)}</b>
            <div class="muted small">${esc(m.timeZone)}</div>
            <div class="row">
              <label>Opens <input type="time" data-start="${m.id}" value="${esc(m.schedule.start)}" /></label>
              <label>Closes <input type="time" data-end="${m.id}" value="${esc(m.schedule.end)}" /></label>
            </div>
            <div class="days" style="margin-top:8px">
              ${WEEKDAY_LABELS.map(
                (label, idx) =>
                  `<button type="button" class="${m.schedule.days.includes(idx as Weekday) ? "on" : ""}" data-day="${m.id}" data-wd="${idx}">${label}</button>`,
              ).join("")}
            </div>
            ${m.isHome ? `<div class="small muted">Home market</div>` : `<button class="btn danger" data-rm="${m.id}">Remove</button>`}
          </div>`,
        )
        .join("")}
      <form id="add-market" class="row">
        <select name="place">
          ${PLACE_CATALOG.map((p, i) => `<option value="${i}">${esc(p.country)} · ${esc(p.city)}</option>`).join("")}
        </select>
        <button class="btn primary" type="submit">Add place</button>
      </form>
    </section>
    <section class="card stack panel">
      <h2>Display and backup</h2>
      <label class="row"><input id="use24" type="checkbox" ${state.settings.use24h ? "checked" : ""}/> Use 24-hour time</label>
      <div class="row">
        <button class="btn" id="export-btn">Export backup</button>
        <label class="btn">Import backup <input id="import-file" type="file" accept="application/json" hidden /></label>
      </div>
      <p class="small muted">Backup is a file on your device. Import replaces the data in this browser.</p>
      <button class="btn" id="note-btn">Open desk note</button>
      <button class="btn" id="notify-btn">Allow notifications</button>
    </section>
  `;
}

function setupModal(): string {
  if (state.settings.setupDone) return "";
  return `<div class="modal-back" id="setup">
    <div class="modal stack">
      <h2>Set up reminders and the desk note</h2>
      <p>One click asks the browser for notification permission and opens the always-on-top note. Browsers only allow both from a click.</p>
      <p class="muted">What the browser may refuse: notifications can be denied; Picture-in-Picture is available in Chrome and Edge, not every browser; a popup can be blocked. If that happens, the app says so and keeps working.</p>
      <button class="btn primary" id="setup-go">Enable notifications and open note</button>
      <button class="btn ghost" id="setup-skip">Not now</button>
      <div id="setup-msg" class="small muted"></div>
    </div>
  </div>`;
}

function render(): void {
  const now = new Date();
  const h = home();
  const pages: Record<string, string> = {
    clocks: renderClocks(now),
    leads: renderLeads(),
    planner: renderPlanner(now),
    converter: renderConverter(now),
    extension: renderExtension(),
    settings: renderSettings(),
  };
  const nav = [
    ["clocks", "Clocks"],
    ["leads", "Leads"],
    ["planner", "Planner"],
    ["converter", "Converter"],
    ["extension", "Extension"],
    ["settings", "Settings"],
  ];
  app.innerHTML = `
    ${renderStrip(now)}
    <div class="shell">
      <div class="brand">
        <div>
          <h1>Global Business <em>Clock</em></h1>
          <p>The time-zone desk for international trade. Leads stay on this device.</p>
        </div>
        <div class="home-now">
          <span class="muted">India now</span>
          <b>${esc(formatClock(now, h.timeZone, state.settings.use24h))}</b>
          <span class="muted">${esc(formatDateLong(now, h.timeZone))}</span>
        </div>
      </div>
      <nav class="nav">
        ${nav.map(([id, label]) => `<button data-route="${id}" class="${route === id ? "active" : ""}">${label}</button>`).join("")}
      </nav>
      ${pages[route] ?? pages.clocks}
    </div>
    <nav class="bottom-nav">
      ${nav.map(([id, label]) => `<button data-route="${id}" class="${route === id ? "active" : ""}">${label}</button>`).join("")}
    </nav>
    ${setupModal()}
  `;
  bind();
}

function bind(): void {
  app.querySelectorAll<HTMLElement>("[data-route]").forEach((el) => {
    el.addEventListener("click", () => setRoute(el.dataset.route || "clocks"));
  });
  app.querySelectorAll<HTMLElement>("[data-ack]").forEach((el) => {
    el.addEventListener("click", () => {
      acknowledge(el.dataset.ack || "");
      setRoute("clocks");
    });
  });
  app.querySelectorAll<HTMLElement>("[data-done]").forEach((el) => {
    el.addEventListener("click", () => {
      const lead = state.leads.find((l) => l.id === el.dataset.done);
      if (lead) {
        lead.status = "done";
        lead.doneAt = new Date().toISOString();
        persist();
        render();
      }
    });
  });
  app.querySelectorAll<HTMLElement>("[data-snooze]").forEach((el) => {
    el.addEventListener("click", () => {
      const lead = state.leads.find((l) => l.id === el.dataset.snooze);
      if (lead) {
        lead.snoozeUntil = new Date(Date.now() + 3600000).toISOString();
        persist();
        render();
      }
    });
  });
  app.querySelectorAll<HTMLElement>("[data-reopen]").forEach((el) => {
    el.addEventListener("click", () => {
      const lead = state.leads.find((l) => l.id === el.dataset.reopen);
      if (lead) {
        lead.status = "open";
        persist();
        render();
      }
    });
  });
  app.querySelectorAll<HTMLElement>("[data-del]").forEach((el) => {
    el.addEventListener("click", () => {
      state.leads = state.leads.filter((l) => l.id !== el.dataset.del);
      persist();
      render();
    });
  });
  const form = app.querySelector<HTMLFormElement>("#lead-form");
  form?.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const data = new FormData(form);
    const lead: Lead = {
      id: uid(),
      name: String(data.get("name") || "").trim(),
      company: String(data.get("company") || "").trim(),
      marketId: String(data.get("marketId") || ""),
      action: String(data.get("action") || "").trim(),
      date: String(data.get("date") || "") || undefined,
      notes: String(data.get("notes") || "").trim() || undefined,
      status: "open",
      createdAt: new Date().toISOString(),
    };
    if (!lead.name || !lead.company || !lead.action || !lead.marketId) return;
    state.leads.push(lead);
    persist();
    render();
  });
  app.querySelector<HTMLInputElement>("#planner-date")?.addEventListener("change", (ev) => {
    plannerDate = (ev.target as HTMLInputElement).value;
    render();
  });
  app.querySelectorAll<HTMLElement>("[data-plan]").forEach((el) => {
    el.addEventListener("click", () => {
      const id = el.dataset.plan || "";
      plannerIds = plannerIds.includes(id) ? plannerIds.filter((x) => x !== id) : [...plannerIds, id];
      if (!plannerIds.includes(home().id)) plannerIds.push(home().id);
      render();
    });
  });
  app.querySelector<HTMLSelectElement>("#conv-zone")?.addEventListener("change", (ev) => {
    converterSource = (ev.target as HTMLSelectElement).value;
    render();
  });
  app.querySelector<HTMLInputElement>("#conv-when")?.addEventListener("change", (ev) => {
    converterWhen = (ev.target as HTMLInputElement).value;
    render();
  });
  app.querySelectorAll<HTMLInputElement>("[data-start]").forEach((el) => {
    el.addEventListener("change", () => {
      const market = state.markets.find((m) => m.id === el.dataset.start);
      if (market && el.value) market.schedule.start = el.value;
      persist();
    });
  });
  app.querySelectorAll<HTMLInputElement>("[data-end]").forEach((el) => {
    el.addEventListener("change", () => {
      const market = state.markets.find((m) => m.id === el.dataset.end);
      if (market && el.value) market.schedule.end = el.value;
      persist();
    });
  });
  app.querySelectorAll<HTMLElement>("[data-day]").forEach((el) => {
    el.addEventListener("click", () => {
      const market = state.markets.find((m) => m.id === el.dataset.day);
      const wd = Number(el.dataset.wd) as Weekday;
      if (!market) return;
      market.schedule.days = market.schedule.days.includes(wd)
        ? market.schedule.days.filter((d) => d !== wd)
        : [...market.schedule.days, wd].sort();
      persist();
      render();
    });
  });
  app.querySelectorAll<HTMLElement>("[data-rm]").forEach((el) => {
    el.addEventListener("click", () => {
      state.markets = state.markets.filter((m) => m.id !== el.dataset.rm);
      persist();
      render();
    });
  });
  app.querySelector<HTMLFormElement>("#add-market")?.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const formEl = ev.target as HTMLFormElement;
    const idx = Number(new FormData(formEl).get("place"));
    const place = PLACE_CATALOG[idx];
    if (!place) return;
    if (state.markets.some((m) => m.city === place.city && m.countryCode === place.countryCode)) return;
    state.markets.push({
      ...place,
      id: uid(),
      schedule: { ...place.schedule, days: [...place.schedule.days] },
    });
    persist();
    render();
  });
  app.querySelector<HTMLInputElement>("#use24")?.addEventListener("change", (ev) => {
    state.settings.use24h = (ev.target as HTMLInputElement).checked;
    persist();
    render();
  });
  app.querySelector("#export-btn")?.addEventListener("click", () => {
    const blob = new Blob([exportBackup(state)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "global-business-clock-backup.json";
    a.click();
    URL.revokeObjectURL(a.href);
  });
  app.querySelector<HTMLInputElement>("#import-file")?.addEventListener("change", async (ev) => {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      state = importBackup(await file.text());
      persist();
      render();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Import failed");
    }
  });
  app.querySelector("#note-btn")?.addEventListener("click", () => {
    void openStickyNote();
  });
  app.querySelector("#notify-btn")?.addEventListener("click", () => {
    void Notification.requestPermission();
  });
  app.querySelector("#close-fallback")?.addEventListener("click", () => {
    fallbackNote = false;
    render();
  });
  app.querySelector("#setup-go")?.addEventListener("click", () => {
    const msg = app.querySelector("#setup-msg");
    const perm = "Notification" in window ? Notification.requestPermission() : Promise.resolve("denied");
    const note = openStickyNote();
    void Promise.all([perm, note]).then(([permission, noteMsg]) => {
      state.settings.setupDone = true;
      persist();
      if (msg) msg.textContent = `Notifications: ${permission}. ${noteMsg}`;
      render();
    });
  });
  app.querySelector("#setup-skip")?.addEventListener("click", () => {
    state.settings.setupDone = true;
    persist();
    render();
  });
}

window.addEventListener("hashchange", () => {
  route = routeFromHash();
  render();
});

persist();
tickReminders();
render();
let lastMinute = "";
setInterval(() => {
  const before = state.reminders.length;
  tickReminders();
  refreshNote();
  const now = new Date();
  const minute = `${now.getUTCHours()}:${now.getUTCMinutes()}:${state.reminders.length}`;
  if (state.reminders.length !== before || (route === "clocks" && minute !== lastMinute)) {
    lastMinute = minute;
    render();
    return;
  }
  lastMinute = minute;
  const strip = app.querySelector(".market-strip");
  if (strip) {
    const wrap = document.createElement("div");
    wrap.innerHTML = renderStrip(now);
    const next = wrap.querySelector(".market-strip");
    if (next) strip.replaceWith(next);
  }
  const homeNow = app.querySelector(".home-now b");
  if (homeNow) homeNow.textContent = formatClock(now, home().timeZone, state.settings.use24h);
  if (route === "clocks") {
    app.querySelectorAll<HTMLElement>(".card .time").forEach((el, i) => {
      const market = state.markets[i];
      if (market) el.textContent = formatClock(now, market.timeZone, state.settings.use24h);
    });
  }
}, 1000);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .catch(() => undefined);
  });
}

