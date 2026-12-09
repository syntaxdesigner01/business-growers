import { describe, expect, it } from "vitest";
import { normalisePhone } from "@/lib/server/config";
import { code, pin, reference } from "@/lib/server/ids";
import { earned, flat, isEarly, maturityDate } from "@/lib/server/interest";
import { addDays, addHours, addMonths, daysBetween, friendly, isDate, parseWhen, shiftMonth, weekday } from "@/lib/server/time";

const account = { ratePct: 15, principal: 0, balance: 100_000, maturesOn: "2027-01-10" as string | null };

describe("interest", () => {
  it("is flat for the whole term and rounds half up", () => {
    expect(flat(100_000, 15)).toBe(15_000);
    expect(flat(125, 4)).toBe(5);
    expect(flat(1_075, 2)).toBe(22); // 21.5
    expect(flat(0, 15)).toBe(0);
    expect(flat(100_000, 0)).toBe(0);
  });

  it("pays nothing when an agreed term is broken, and the full rate from the last day", () => {
    expect(isEarly(account, "2027-01-09")).toBe(true);
    expect(earned(account, "2027-01-09")).toBe(0);
    expect(earned(account, "2027-01-10")).toBe(15_000);
  });

  it("earns at any time where there is no agreed period", () => {
    expect(earned({ ...account, ratePct: 4, maturesOn: null }, "2026-01-01")).toBe(4_000);
  });

  it("works a fixed deposit out on the lump sum it opened with", () => {
    expect(earned({ ...account, principal: 200_000 }, "2027-02-01")).toBe(30_000);
  });

  it("sets the maturity date from the term", () => {
    expect(maturityDate("2026-07-10", 6)).toBe("2027-01-10");
    expect(maturityDate("2026-08-31", 6)).toBe("2027-03-03"); // overflows as PHP did
    expect(maturityDate("2026-07-10", 0)).toBeNull();
  });
});

describe("Lagos dates", () => {
  it("does calendar arithmetic", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addMonths("2024-01-31", 1)).toBe("2024-03-02");
    expect(shiftMonth("2027-03-31", -1)).toBe("2027-02");
    expect(daysBetween("2026-12-01 23:59:00", "2026-12-02")).toBe(1);
    expect(weekday("2026-12-06")).toBe(0);
    expect(addHours("2026-12-09 23:30:00", 48)).toBe("2026-12-11 23:30:00");
    expect(friendly("2026-12-09 00:05:00")).toBe("9 Dec 2026, 12:05am");
    expect(isDate("2026-02-30")).toBe(false);
  });

  it("reads a time with a zone into Lagos, and one without as Lagos already", () => {
    expect(parseWhen("2026-12-09T13:05:00.000Z")).toBe("2026-12-09 14:05:00");
    expect(parseWhen("2026-12-09T13:05:00+0100")).toBe("2026-12-09 13:05:00");
    expect(parseWhen("2026-12-09 13:05")).toBe("2026-12-09 13:05:00");
    expect(parseWhen("2026-12-09")).toBe("2026-12-09 00:00:00");
    expect(parseWhen("yesterday")).toBeNull();
    expect(parseWhen(5)).toBeNull();
  });
});

describe("system-made codes", () => {
  it("have the agreed shapes", () => {
    expect(code("C", 142)).toBe("BG-C-0142");
    expect(reference("SAV", "2026-10-26 09:00:00")).toMatch(/^SAV-261026-[A-Z0-9]{8}$/);
    expect(pin()).toMatch(/^[A-HJ-NP-Z2-9]{4}$/);
    expect(normalisePhone("+234 803 000 0001")).toBe("08030000001");
  });
});
