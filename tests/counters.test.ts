import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Ids and codes come from counters/{name}, allocated by Tx.next. If the seed leaves one out,
// the first record the app creates after seeding starts at 1 and overwrites a seeded one —
// which is exactly what happened to customer codes and very nearly to markets. This reads both
// sides from the source so they cannot drift apart again without a test failing.

const read = (relative: string) => readFileSync(fileURLToPath(new URL(relative, import.meta.url)), "utf8");

function allocatedNames(): string[] {
  const sources = [
    "../lib/server/services/customers.ts",
    "../lib/server/services/staff.ts",
    "../lib/server/services/cards.ts",
    "../lib/server/services/savings.ts",
    "../lib/server/services/withdrawals.ts",
    "../lib/server/services/loans.ts",
    "../lib/server/services/remittances.ts",
    "../lib/server/services/messages.ts",
    "../lib/server/services/expenses.ts",
  ];
  const found = new Set<string>();
  for (const path of sources) {
    for (const match of read(path).matchAll(/(?:tx|transaction)\.next\("([a-z_]+)"\)/g)) found.add(match[1]);
  }
  return [...found].sort();
}

function seededNames(): string[] {
  const seed = read("../scripts/seed-data.ts");
  const block = seed.slice(seed.indexOf("const counters: Record<string, number> = {"));
  return [...block.slice(0, block.indexOf("};")).matchAll(/^\s{4}([a-z_]+):/gm)].map((m) => m[1]).sort();
}

describe("the seed's counters", () => {
  it("covers every counter the services allocate from", () => {
    const allocated = allocatedNames();
    expect(allocated.length).toBeGreaterThan(5); // the regex still matches something
    const seeded = seededNames();
    expect(seeded).toEqual(expect.arrayContaining(allocated));
  });

  it("does not seed counters nothing allocates from", () => {
    // Not fatal, but a leftover name means a service was renamed and the seed was not.
    const allocated = allocatedNames();
    const stale = seededNames().filter((name) => !allocated.includes(name));
    expect(stale, `seeded but never allocated: ${stale.join(", ")}`).toEqual([]);
  });
});
