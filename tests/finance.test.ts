import { describe, expect, it } from "vitest";
import { byDay, compareEntries, EFFECTS, entry, runningCash, totals, type Entry, type EntryKind } from "@/lib/server/finance/entries";
import { csvField, csvFilename, entriesCsv, MAX_ROWS } from "@/lib/server/finance/csv";

// The books, checked as arithmetic. Every one of these is a mistake that would be invisible on
// screen — a figure that looks plausible and is wrong by exactly one event.

const SHELL = {
  source: "test", sourceId: 1, reference: null, party: null,
  staff: null, staffId: null, marketId: null, status: "ok",
};
const at = (day: string, time = "09:00:00") => `${day} ${time}`;
const make = (kind: EntryKind, amount: number, when = at("2026-12-10"), id = 1): Entry =>
  entry(kind, amount, { ...SHELL, at: when, sourceId: id });

describe("what each kind does to the books", () => {
  it("takes a collection as cash in and as money owed to the saver, never as income", () => {
    const row = make("collection", 1000);
    expect(row.cash).toBe(1000);
    expect(row.heldForSavers).toBe(1000);
    expect(row.income).toBe(0);
  });

  it("takes the co-op's day as income, moving no cash", () => {
    // The cash arrived with the collection; keeping a day only reduces what the saver can claim.
    const row = make("commission", 1000);
    expect(row.income).toBe(1000);
    expect(row.cash).toBe(0);
    expect(row.heldForSavers).toBe(-1000);
  });

  it("undoes a collection that was taken back later, in the period it was taken back", () => {
    const took = make("collection", 3_000, at("2026-11-20"), 1);
    const back = make("collection_back", 3_000, at("2026-12-05"), 1);
    expect(back.cash).toBe(-3_000);
    expect(back.heldForSavers).toBe(-3_000);
    const sums = totals([took, back]);
    expect(sums.cashIn).toBe(3_000);
    expect(sums.cashOut).toBe(3_000);
    expect(sums.net).toBe(0);
    expect(sums.heldForSavers).toBe(0);
  });

  it("hands that day back when the payout it was taken for is declined", () => {
    const taken = make("commission", 1000);
    const back = make("commission_back", 1000);
    expect(taken.income + back.income).toBe(0);
    expect(taken.heldForSavers + back.heldForSavers).toBe(0);
  });

  it("counts a loan's interest as owed to us as well as earned", () => {
    // disburse() writes balance = amount + interest, and repayments reduce the two together.
    const out = make("loan_out", 100_000);
    const interest = make("interest", 4_000);
    expect(out.cash).toBe(-100_000);
    expect(interest.cash).toBe(0);
    expect(out.loansReceivable + interest.loansReceivable).toBe(104_000);
    expect(interest.income).toBe(4_000);
  });

  it("moves nothing at all for a hand-in", () => {
    const row = make("remittance", 48_200);
    expect([row.cash, row.income, row.heldForSavers, row.loansReceivable, row.owedByStaff])
      .toEqual([0, 0, 0, 0, 0]);
  });

  it("treats a short count as a debt, not a loss", () => {
    const row = make("shortage", 1_400);
    // The cash is not in the office...
    expect(row.cash).toBe(-1_400);
    // ...but the collector owes it, so nothing has been lost yet.
    expect(row.owedByStaff).toBe(1_400);
    expect(row.income).toBe(0);
  });

  it("pays the debt down when the money comes back, still touching no profit", () => {
    const row = make("payback", 1_400);
    expect(row.cash).toBe(1_400);
    expect(row.owedByStaff).toBe(-1_400);
    expect(row.income).toBe(0);
  });

  it("only turns it into a loss when the office writes it off, and moves no cash doing so", () => {
    const row = make("write_off", 1_400);
    expect(row.income).toBe(-1_400);
    expect(row.owedByStaff).toBe(-1_400);
    // The money left when the shortage was counted. Taking it again would take it twice.
    expect(row.cash).toBe(0);
  });

  it("takes an expense off both the cash and the profit", () => {
    const row = make("expense", 60_000);
    expect(row.cash).toBe(-60_000);
    expect(row.income).toBe(-60_000);
  });

  it("never carries a negative amount, whatever it is handed", () => {
    expect(make("payout", -5_000).amount).toBe(5_000);
    expect(make("payout", -5_000).cash).toBe(-5_000);
  });
});

describe("a card's whole life", () => {
  it("leaves the co-op one day and the saver thirty", () => {
    // 31 days at ₦1,000: thirty-one collections, the day kept, then the saver takes the rest.
    const rows: Entry[] = [];
    for (let day = 1; day <= 31; day += 1) rows.push(make("collection", 1000, at(`2026-12-${String(day).padStart(2, "0")}`), day));
    rows.push(make("commission", 1000, at("2026-12-31", "12:00:00"), 100));
    rows.push(make("payout", 30_000, at("2026-12-31", "15:00:00"), 101));

    const sums = totals(rows);
    expect(sums.earned).toBe(1_000);          // the one day, and only that
    expect(sums.cashIn).toBe(31_000);
    expect(sums.cashOut).toBe(30_000);
    expect(sums.net).toBe(1_000);             // what the co-op is left holding
    expect(sums.heldForSavers).toBe(0);       // the saver has been paid out in full
  });
});

describe("a loan's whole life", () => {
  it("comes back to nothing owed, not to minus the interest", () => {
    const rows = [
      make("loan_out", 100_000, at("2026-06-01"), 1),
      make("interest", 4_000, at("2026-06-01"), 1),
      make("repayment", 4_000, at("2026-09-01"), 2),
      make("repayment", 100_000, at("2026-12-01"), 3),
    ];
    const sums = totals(rows);
    expect(sums.loansReceivable).toBe(0);
    expect(sums.earned).toBe(4_000);
    expect(sums.net).toBe(4_000);
  });
});

describe("every naira counted once", () => {
  it("does not count a collection again when the cash is handed in", () => {
    const rows = [
      make("collection", 5_000, at("2026-12-10", "09:00:00"), 1),
      make("collection", 3_000, at("2026-12-10", "10:00:00"), 2),
      make("remittance", 8_000, at("2026-12-10", "17:00:00"), 3),
    ];
    expect(totals(rows).cashIn).toBe(8_000);
  });

  it("does not count the day kept as cash on top of the collection it came from", () => {
    const rows = [make("collection", 1_000), make("commission", 1_000)];
    const sums = totals(rows);
    expect(sums.cashIn).toBe(1_000);
    expect(sums.earned).toBe(1_000);
  });
});

describe("profit", () => {
  it("is what was earned less what was spent, and can be negative", () => {
    const rows = [
      make("commission", 201_300),
      make("interest", 48_000),
      make("expense", 186_650),
    ];
    const sums = totals(rows);
    expect(sums.earned).toBe(249_300);
    expect(sums.spent).toBe(186_650);
    expect(sums.profit).toBe(62_650);

    const thin = totals([make("commission", 1_000), make("expense", 60_000)]);
    expect(thin.profit).toBe(-59_000);
  });

  it("leaves profit alone for a shortage, and books it as owed instead", () => {
    const sums = totals([make("commission", 10_000), make("shortage", 1_400)]);
    expect(sums.profit).toBe(10_000);
    expect(sums.owedByStaff).toBe(1_400);
    // The cash is still gone, whatever anybody owes.
    expect(sums.cashOut).toBe(1_400);
  });

  it("counts a written-off shortfall against profit", () => {
    const sums = totals([make("commission", 10_000), make("shortage", 1_400), make("write_off", 1_400)]);
    expect(sums.profit).toBe(8_600);
    expect(sums.owedByStaff).toBe(0);
    // And the cash only ever left once.
    expect(sums.cashOut).toBe(1_400);
  });
});

describe("the running balance", () => {
  it("reads today's cash on the newest row and walks back from there", () => {
    const rows = [
      make("expense", 4_500, at("2026-12-20", "15:00:00"), 3),
      make("collection", 2_000, at("2026-12-20", "10:00:00"), 2),
      make("payout", 9_000, at("2026-12-19", "11:00:00"), 1),
    ];
    expect(runningCash(rows, 100_000)).toEqual([100_000, 104_500, 102_500]);
  });

  it("ignores the kinds that move no cash", () => {
    const rows = [
      make("commission", 1_000, at("2026-12-20", "12:00:00"), 2),
      make("collection", 1_000, at("2026-12-20", "11:00:00"), 1),
    ];
    expect(runningCash(rows, 50_000)).toEqual([50_000, 50_000]);
  });
});

describe("sorting", () => {
  it("is newest first and settles ties the same way every time", () => {
    const same = at("2026-12-20", "09:00:00");
    const rows = [
      make("expense", 1, same, 5),
      make("collection", 1, same, 7),
      make("collection", 1, same, 9),
      make("payout", 1, at("2026-12-21"), 1),
    ];
    const order = [...rows].sort(compareEntries);
    expect(order[0].at).toBe(at("2026-12-21"));
    // Within the same second: collections before expenses, newest id first inside a kind.
    expect(order.slice(1).map((r) => [r.kind, r.sourceId])).toEqual([
      ["collection", 9], ["collection", 7], ["expense", 5],
    ]);
    // Sorting twice does not reorder anything.
    expect([...order].sort(compareEntries)).toEqual(order);
  });
});

describe("the cash book", () => {
  it("opens each day where the one before it closed", () => {
    const rows = [
      make("collection", 10_000, at("2026-12-18", "09:00:00"), 1),
      make("expense", 2_000, at("2026-12-18", "16:00:00"), 2),
      make("collection", 5_000, at("2026-12-19", "09:00:00"), 3),
      make("payout", 1_000, at("2026-12-20", "09:00:00"), 4),
    ];
    const days = byDay(rows, 100_000);
    expect(days.map((d) => [d.day, d.opening, d.in, d.out, d.closing])).toEqual([
      ["2026-12-18", 100_000, 10_000, 2_000, 108_000],
      ["2026-12-19", 108_000, 5_000, 0, 113_000],
      ["2026-12-20", 113_000, 0, 1_000, 112_000],
    ]);
  });

  it("leaves out a day nothing happened on", () => {
    const days = byDay([make("collection", 1_000, at("2026-12-18"), 1)], 0);
    expect(days.map((d) => d.day)).toEqual(["2026-12-18"]);
  });

  it("ends where the running balance says it should", () => {
    const rows = [
      make("payout", 1_000, at("2026-12-20"), 3),
      make("collection", 5_000, at("2026-12-19"), 2),
      make("collection", 10_000, at("2026-12-18"), 1),
    ];
    const closing = byDay([...rows].reverse(), 100_000).at(-1)!.closing;
    expect(closing).toBe(114_000);
    expect(runningCash(rows, closing).at(-1)! - rows.at(-1)!.cash).toBe(100_000);
  });
});

describe("the effects table", () => {
  it("covers every kind, so a new one cannot be added without deciding what it does", () => {
    // Derived from the table itself, not written out by hand: a list typed out here would let a
    // new kind be added without anybody deciding what it does.
    for (const kind of Object.keys(EFFECTS) as EntryKind[]) expect(make(kind, 100).amount).toBe(100);
    expect(Object.keys(EFFECTS)).toHaveLength(13);
  });

  it("makes a payback the exact mirror of the shortage it answers", () => {
    const sums = totals([make("shortage", 1_400), make("payback", 1_400)]);
    expect(sums.profit).toBe(0);
    expect(sums.owedByStaff).toBe(0);
    expect(sums.cashIn).toBe(1_400);
    expect(sums.cashOut).toBe(1_400);
  });

  it("makes a write-off the other way the same debt ends", () => {
    const sums = totals([make("shortage", 1_400), make("write_off", 1_400)]);
    // The debt is cleared either way; the difference is who ends up out of pocket.
    expect(sums.owedByStaff).toBe(0);
    expect(sums.profit).toBe(-1_400);
    expect(sums.cashIn).toBe(0);
  });
});

describe("the export", () => {
  const row = (kind: EntryKind, amount: number, extra: Partial<Entry> = {}): Entry =>
    ({ ...entry(kind, amount, { ...SHELL, at: at("2026-12-20", "14:05:00") }), ...extra });

  it("starts with a byte order mark, or Excel mangles every ₦ in it", () => {
    expect(entriesCsv([row("collection", 1_000)], 0).startsWith("﻿")).toBe(true);
  });

  it("neutralises a note that a spreadsheet would run as a formula", () => {
    // Posting notes are free text typed by collectors on phones, and this file opens in Excel.
    expect(csvField("=cmd|' /c calc'!A1")).toBe("'=cmd|' /c calc'!A1");
    expect(csvField("+41 800")).toBe("'+41 800");
    expect(csvField("@SUM(A1:A9)")).toBe("'@SUM(A1:A9)");
    expect(csvField("-dangerous")).toBe("'-dangerous");
    // An ordinary name is left exactly as it is.
    expect(csvField("Ifunanya Q. Ezieke")).toBe("Ifunanya Q. Ezieke");
  });

  it("leaves numbers alone, so a negative amount is a number and not an apostrophe", () => {
    expect(csvField(-9_350)).toBe("-9350");
    expect(csvField(0)).toBe("0");
    expect(csvField(null)).toBe("");
  });

  it("quotes a field holding a comma, a quote or a newline", () => {
    expect(csvField("Lagos Island, LG")).toBe('"Lagos Island, LG"');
    expect(csvField('He said "take it"')).toBe('"He said ""take it"""');
    expect(csvField("two\nlines")).toBe('"two\nlines"');
  });

  it("puts the money in the right column and carries the running balance", () => {
    const rows = [
      row("expense", 4_500),
      { ...row("collection", 2_000), at: at("2026-12-20", "09:00:00") },
    ];
    const lines = entriesCsv(rows, 100_000).split("\r\n");
    // The byte order mark leads the first line; the header follows it.
    expect(lines[0]).toBe("\uFEFFDate,Time,Reference,Type,Direction,Who,Staff,In,Out,Balance,Earned,Spent,Status,Source");
    // The expense: nothing in, 4,500 out, balance as it stands now.
    expect(lines[1].split(",").slice(7, 12)).toEqual(["", "4500", "100000", "", "4500"]);
    // The collection before it: 2,000 in, and the balance it left behind.
    expect(lines[2].split(",").slice(7, 10)).toEqual(["2000", "", "104500"]);
  });

  it("says so rather than going quiet when a period holds more than it will write", () => {
    const many = Array.from({ length: MAX_ROWS + 5 }, (_, i) => row("collection", 100 + i));
    const out = entriesCsv(many, 0);
    expect(out.split("\r\n").length).toBeLessThan(MAX_ROWS + 10);
    expect(out).toContain("Narrow the period");
  });

  it("names the file after the period it covers", () => {
    expect(csvFilename("2026-12-01", "2026-12-21")).toBe("finance-2026-12-01_2026-12-21.csv");
  });
});
