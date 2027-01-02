import { readdirSync, readFileSync } from "node:fs";
import { describe as group, expect, it } from "vitest";
import { collectPage, describe, kindOf, readCursor, writeCursor } from "@/lib/server/history";

const say = (action: string, details: unknown = null, names = {}) => describe({ action, subject: "", details }, names);

group("the wording", () => {
  it("says who paid, for how long and how much", () => {
    expect(say("posting.create", { days: 1, amount: 1000 }, { saver: "Ngozi Eze" }))
      .toEqual({ what: "Ngozi Eze paid for 1 day", amount: 1000, note: null });
    expect(say("posting.create", { days: 3, amount: 3000 }, { saver: "Ngozi Eze" }).what).toBe("Ngozi Eze paid for 3 days");
  });

  it("says what a card was opened at, and when it opened by itself", () => {
    expect(say("card.open", { daily_amount: 2000 }, { saver: "Uche" }).what).toBe("Card opened for Uche at ₦2,000 a day");
    expect(say("card.open", { daily_amount: 2000 }, { saver: "Uche", rolled: true }).what).toBe("Next card opened for Uche at ₦2,000 a day");
  });

  it("keeps the reason somebody gave", () => {
    expect(say("posting.reverse", { note: "Wrong saver" }, { saver: "Uche", amount: 500 }))
      .toEqual({ what: "Payment from Uche reversed", amount: 500, note: "Wrong saver" });
  });

  it("copes with a record that has gone, and with details saved as a list", () => {
    expect(say("posting.approve").what).toBe("Payment from a saver approved");
    expect(say("settings.update", ["min_daily_amount"])).toEqual({ what: "Settings changed", amount: null, note: "min daily amount" });
  });

  it("still shows an action nobody has worded", () => {
    expect(say("thing.new_step").what).toBe("Thing new step");
  });

  it("has words for every action the services record", () => {
    const folder = "lib/server/services";
    const source = readdirSync(folder).map((file) => readFileSync(`${folder}/${file}`, "utf8")).join("\n");
    const prefixes = "posting|card|customer|withdrawal|remittance|loan|expense|salary|staff|market|permissions|message|auth|impersonate";
    const actions = new Set([...source.matchAll(new RegExp(`"((?:${prefixes})\\.[a-z_]+)"`, "g"))].map((m) => m[1]));
    expect(actions.size).toBeGreaterThan(35);
    const fallback = (action: string) => { const t = action.replace(/[_.]/g, " "); return t[0].toUpperCase() + t.slice(1); };
    expect([...actions].filter((action) => say(action).what === fallback(action))).toEqual([]);
  });

  it("files every action under something", () => {
    expect(kindOf("posting.create")).toBe("Collections");
    expect(kindOf("salary.pay")).toBe("Expenses");
    expect(kindOf("auth.login")).toBe("Sign-ins");
  });
});

group("a page of history", () => {
  // Newest first: `perDay` entries on each of these days.
  const entries = (days: string[], perDay: number) => days.flatMap((day, d) =>
    Array.from({ length: perDay }, (_, i) => ({ at: `${day} 10:00:00`, id: String(1000 - d * 100 - i) })));
  const reader = (all: { at: string; id: string }[]) => async (after: { at: string; id: string } | null, limit: number) => {
    const from = after ? all.findIndex((e) => e.id === after.id) + 1 : 0;
    return all.slice(from, from + limit);
  };
  const ids = async (batch: { id: string }[]) => batch.map((e) => e.id);

  it("finishes the day it is on, then carries straight on", async () => {
    const all = entries(["2027-01-02", "2027-01-01", "2026-12-31"], 4);
    const first = await collectPage(null, reader(all), ids, { page: 5, batch: 3, scan: 100 });
    expect(first.rows).toHaveLength(8);
    expect(first.split).toBe(false);
    const second = await collectPage(first.next, reader(all), ids, { page: 5, batch: 3, scan: 100 });
    expect([...first.rows, ...second.rows]).toEqual(all.map((e) => e.id));
    expect(second.next).toBeNull();
  });

  it("finds something old without being asked page by page", async () => {
    const all = entries(["2027-01-02", "2027-01-01", "2026-12-31"], 4);
    const only = async (batch: { id: string }[]) => batch.map((e) => (e.id === all[11].id ? e.id : null));
    expect((await collectPage(null, reader(all), only, { page: 5, batch: 5, scan: 100 })).rows).toEqual([all[11].id]);
  });

  it("stops after a fair look, and says so", async () => {
    const all = entries(["2027-01-02"], 12);
    const none = async (batch: unknown[]) => batch.map(() => null);
    const found = await collectPage(null, reader(all), none, { page: 5, batch: 4, scan: 8 });
    expect(found).toEqual({ rows: [], next: all[7], split: true });
  });

  it("reads back the cursor it wrote, and nothing else", () => {
    const cursor = { at: "2027-01-02 10:00:00", id: "1798906753000123" };
    expect(readCursor(writeCursor(cursor))).toEqual(cursor);
    expect(readCursor("2027-01-02|../x")).toBeNull();
    expect(readCursor(null)).toBeNull();
  });
});
