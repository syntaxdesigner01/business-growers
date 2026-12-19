import { describe, expect, it } from "vitest";
import {
  availableNow,
  boxesRemaining,
  commissionCharged,
  commissionDue,
  commissionForDays,
  type Countable,
  grossPaid,
  payableOnCompletion,
  split,
} from "@/lib/server/cards";

const card = (over: Partial<Countable> = {}): Countable => ({
  dailyAmount: 1000,
  daysPaid: 0,
  cycleDays: 31,
  withdrawnAmount: 0,
  commissionAmount: 0,
  commissionTakenAt: null,
  ...over,
});

describe("commissionForDays", () => {
  // The worked examples the client gave, to the naira.
  it("keeps one day for three full cards and a part-filled fourth", () => {
    expect(commissionForDays(1000, 3 * 31 + 15)).toBe(4000);
  });

  it("keeps one day from a saver who paid three days and stopped", () => {
    expect(commissionForDays(1000, 3)).toBe(1000);
  });

  it("keeps one day for exactly one full card", () => {
    expect(commissionForDays(1000, 31)).toBe(1000);
  });

  it("keeps two days once the saver is one day into a second card", () => {
    expect(commissionForDays(1000, 32)).toBe(2000);
  });

  it("keeps nothing from a saver who has paid nothing", () => {
    expect(commissionForDays(1000, 0)).toBe(0);
    expect(commissionForDays(1000, -3)).toBe(0);
  });

  it.each([
    [0, 0],
    [1, 1],
    [30, 1],
    [31, 1],
    [32, 2],
    [61, 2],
    [62, 2],
    [63, 3],
    [93, 3],
    [108, 4],
  ])("charges %i days as %i cards", (days, cards) => {
    expect(commissionForDays(200, days)).toBe(200 * cards);
  });

  it("honours a card length other than 31", () => {
    expect(commissionForDays(500, 15, 10)).toBe(500 * 2);
  });
});

describe("one card", () => {
  it("charges nothing until a box is filled", () => {
    expect(commissionDue(card({ daysPaid: 0 }))).toBe(0);
    expect(commissionDue(card({ daysPaid: 1 }))).toBe(1000);
  });

  it("charges nothing twice", () => {
    expect(commissionDue(card({ daysPaid: 20, commissionTakenAt: "2026-12-19 10:00:00" }))).toBe(0);
  });

  it("keeps a day that has been taken out of the saver's total", () => {
    const taken = card({ daysPaid: 20, commissionAmount: 1000, commissionTakenAt: "2026-12-19 10:00:00" });
    expect(commissionCharged(taken)).toBe(1000);
    expect(availableNow(taken)).toBe(20_000 - 1000);
    // and is not charged a second time on top
    expect(availableNow({ ...taken, withdrawnAmount: 5000 })).toBe(20_000 - 1000 - 5000);
  });

  it("gives back thirty of the thirty-one days", () => {
    const full = card({ daysPaid: 31 });
    expect(grossPaid(full)).toBe(31_000);
    expect(payableOnCompletion(full)).toBe(30_000);
    expect(availableNow(full)).toBe(30_000);
  });

  it("takes what was already withdrawn off what is left", () => {
    expect(availableNow(card({ daysPaid: 10, withdrawnAmount: 4000 }))).toBe(10_000 - 1000 - 4000);
  });

  it("never offers less than nothing", () => {
    expect(availableNow(card({ daysPaid: 2, withdrawnAmount: 99_000 }))).toBe(0);
  });

  it("counts the boxes left", () => {
    expect(boxesRemaining(card({ daysPaid: 0 }))).toBe(31);
    expect(boxesRemaining(card({ daysPaid: 30 }))).toBe(1);
    expect(boxesRemaining(card({ daysPaid: 31 }))).toBe(0);
  });
});

describe("split", () => {
  it("fits a payment that stays on the card", () => {
    expect(split(boxesRemaining(card({ daysPaid: 10 })), 5)).toEqual({ onThisCard: 5, spill: 0 });
  });

  it("spills the rest into the next card", () => {
    expect(split(boxesRemaining(card({ daysPaid: 29 })), 5)).toEqual({ onThisCard: 2, spill: 3 });
  });

  it("sends everything on when the card is already full", () => {
    expect(split(boxesRemaining(card({ daysPaid: 31 })), 4)).toEqual({ onThisCard: 0, spill: 4 });
  });
});

describe("the two ways of counting agree", () => {
  // Walk a saver through `days` of contributions one card at a time, charging each card the
  // way the service will, and check the total against the aggregate rule. This is what says
  // the per-card model really implements "one day per started cycle".
  const walk = (dailyAmount: number, days: number, cycleDays = 31) => {
    let left = days;
    let kept = 0;
    while (left > 0) {
      const filled = Math.min(left, cycleDays);
      kept += commissionDue(card({ dailyAmount, daysPaid: filled, cycleDays }));
      left -= filled;
    }
    return kept;
  };

  it.each([0, 1, 2, 15, 30, 31, 32, 45, 61, 62, 63, 93, 108, 200, 365])("after %i days", (days) => {
    expect(walk(1000, days)).toBe(commissionForDays(1000, days));
  });

  it("holds for other daily amounts and card lengths", () => {
    for (const daily of [200, 500, 5000]) {
      for (const cycle of [7, 31, 60]) {
        for (const days of [0, 1, 6, 7, 8, 59, 60, 61, 130]) {
          expect(walk(daily, days, cycle)).toBe(commissionForDays(daily, days, cycle));
        }
      }
    }
  });
});
