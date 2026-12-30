import { describe, expect, it } from "vitest";
import { isTrustedAppUrl } from "../src/shared/app-path";
import { importBackup } from "../src/shared/storage";
import { defaultState } from "../src/shared/defaults";

describe("trusted app address", () => {
  it("accepts only the GitHub Pages app path", () => {
    expect(isTrustedAppUrl("https://dippaun.github.io/global-business-clock/")).toBe(true);
    expect(isTrustedAppUrl("https://dippaun.github.io/global-business-clock/#/leads")).toBe(true);
    expect(isTrustedAppUrl("https://dippaun.github.io/global-business-clock")).toBe(true);
  });

  it("rejects other projects on the same origin and the old host", () => {
    expect(isTrustedAppUrl("https://dippaun.github.io/")).toBe(false);
    expect(isTrustedAppUrl("https://dippaun.github.io/other-project/")).toBe(false);
    expect(isTrustedAppUrl("https://dippaun.github.io/global-business-clock-notes/")).toBe(false);
    expect(isTrustedAppUrl("https://example.com/global-business-clock/")).toBe(false);
  });

  it("allows a test origin only when the caller passes it", () => {
    const local = "http://127.0.0.1:4174/global-business-clock/";
    expect(isTrustedAppUrl(local)).toBe(false);
    expect(isTrustedAppUrl(local, ["http://127.0.0.1:4174"])).toBe(true);
    expect(isTrustedAppUrl("http://127.0.0.1:4174/other/", ["http://127.0.0.1:4174"])).toBe(false);
  });
});

describe("backup import", () => {
  it("accepts a backup exported by the previous copy of the app", () => {
    const state = defaultState();
    state.leads.push({
      id: "lead-1",
      name: "Moved lead",
      company: "Example Co",
      marketId: "lk-colombo",
      action: "Call",
      status: "open",
      createdAt: "2026-12-30T07:00:00.000Z",
    });
    const raw = JSON.stringify({ app: "Global Business Clock", exportedAt: "2026-12-30T07:00:00.000Z", state });
    const imported = importBackup(raw);
    expect(imported.leads[0]?.name).toBe("Moved lead");
  });
});
