import { describe, expect, it } from "vitest";
import { checkSettings } from "@/lib/server/services/settings";

describe("checkSettings", () => {
  it("writes the numbers the card runs on", () => {
    expect(
      checkSettings({ cycle_days: 31, min_daily_amount: 200, withdrawal_notice_days: 2 }),
    ).toEqual([
      ["cycle_days", "31"],
      ["min_daily_amount", "200"],
      ["withdrawal_notice_days", "2"],
    ]);
  });

  it("keeps a loan rate inside what a rate can be", () => {
    expect(checkSettings({ micro_credit_rate: 4.5 })).toEqual([["micro_credit_rate", "4.5"]]);
    expect(() => checkSettings({ micro_credit_rate: -1 })).toThrow(/0 to 1000/);
    expect(() => checkSettings({ business_goal_rate: 5000 })).toThrow(/0 to 1000/);
    expect(() => checkSettings({ micro_credit_rate: "soon" })).toThrow(/must be a number/);
  });

  it("refuses a card too short to have a card's meaning", () => {
    expect(() => checkSettings({ cycle_days: 1 })).toThrow(/at least 2 boxes/);
    expect(() => checkSettings({ cycle_days: 31.5 })).toThrow(/must be a number/);
  });

  it("holds the commission at one day a card", () => {
    expect(checkSettings({ commission_days_per_cycle: 1 })).toEqual([["commission_days_per_cycle", "1"]]);
    expect(() => checkSettings({ commission_days_per_cycle: 2 })).toThrow(/exactly one day/);
  });

  it("points a retired setting at what replaced it", () => {
    expect(() => checkSettings({ withdrawal_notice_hours: 48 })).toThrow(/withdrawal_notice_days/);
    expect(() => checkSettings({ min_opening_amount: 0 })).toThrow(/min_daily_amount/);
    expect(() => checkSettings({ package_cash_out_fee: 0 })).toThrow(/food baskets/);
  });

  it("leaves anything that is not a number alone", () => {
    expect(checkSettings({ office_address: "14 Apapa Road" })).toEqual([["office_address", "14 Apapa Road"]]);
  });

  it("will not save nothing", () => {
    expect(() => checkSettings({})).toThrow(/Nothing to save/);
    expect(() => checkSettings(null)).toThrow(/Nothing to save/);
    expect(() => checkSettings({ "Bad Key": 1 })).toThrow(/simple values/);
  });
});
