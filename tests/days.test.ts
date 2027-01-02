import { describe, expect, it } from "vitest";
import { activeDays } from "@/lib/server/repositories/days";

// The remittance page's earlier days: nothing recorded may fall off the list at midnight.
const postedOn = (...days: string[]) => async (before: string) =>
  days.filter((day) => day < before).sort().at(-1) ?? null;

describe("activeDays", () => {
  it("still shows yesterday once today has started", async () => {
    const found = await activeDays("2026-12-31", 7, [], postedOn("2026-12-29", "2026-12-30", "2026-12-31"));
    expect(found).toEqual({ days: ["2026-12-30", "2026-12-29"], more: false });
  });

  it("steps over quiet days and across a year end", async () => {
    const found = await activeDays("2027-01-02", 7, [], postedOn("2026-12-20", "2026-12-31"));
    expect(found.days).toEqual(["2026-12-31", "2026-12-20"]);
  });

  it("includes a day with a round but no posting, and lists a shared day once", async () => {
    const found = await activeDays("2027-01-02", 7, ["2026-12-30", "2026-12-31", "2026-12-31"], postedOn("2026-12-31"));
    expect(found.days).toEqual(["2026-12-31", "2026-12-30"]);
  });

  it("says when there is more, and the next page carries straight on", async () => {
    const posted = postedOn("2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31");
    const first = await activeDays("2027-01-01", 2, [], posted);
    expect(first).toEqual({ days: ["2026-12-31", "2026-12-30"], more: true });
    const second = await activeDays("2026-12-30", 2, [], posted);
    expect(second).toEqual({ days: ["2026-12-29", "2026-12-28"], more: false });
  });

  it("is empty when nothing was ever recorded", async () => {
    expect(await activeDays("2027-01-02", 7, [], postedOn())).toEqual({ days: [], more: false });
  });
});
