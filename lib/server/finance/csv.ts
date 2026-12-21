import "server-only";
import { KIND_LABELS, runningCash, type Entry } from "./entries";

// The books as a file. One builder feeds both the screen and the export, so the two can never
// disagree about what a period contains — which is the actual requirement, more than the format.
//
// Buffered, not streamed. A stream that dies halfway sends a truncated CSV under HTTP 200, and a
// financial export that is silently short is far worse than a clean refusal. A quarter of this
// ledger is a few megabytes of text; buffering it costs nothing.

/** A backstop behind the 92-day range cap, in case a range ever holds far more than expected. */
export const MAX_ROWS = 50_000;

/**
 * Spreadsheets treat a leading `=`, `+`, `-` or `@` as the start of a formula, so a cell can run
 * code when the file is opened. Posting notes and payee names are free text typed by collectors
 * on phones, and this file is opened in Excel — so a text field that starts with one is prefixed
 * with an apostrophe, which Excel strips on display and never executes.
 *
 * Numbers are written as numbers and never go through here, so a negative amount is still −9350
 * and not '−9350.
 */
function guard(text: string): string {
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}

/** RFC 4180: double the quotes, wrap anything holding a comma, quote or newline. */
export function csvField(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  const safe = guard(value);
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

const HEADERS = [
  "Date", "Time", "Reference", "Type", "Direction", "Who", "Staff",
  "In", "Out", "Balance", "Earned", "Spent", "Status", "Source",
];

/** Which way the money went, in a word a spreadsheet can group on. */
function direction(row: Entry): string {
  if (row.cash > 0) return "In";
  if (row.cash < 0) return "Out";
  if (row.income !== 0) return row.income > 0 ? "Earned" : "Spent";
  return "Transfer";
}

/**
 * The whole period as one file, newest first — the same order and the same running balance the
 * screen shows, so a figure can be checked against the file it came from.
 *
 * `closing` is the cash position the newest entry leaves behind.
 */
export function entriesCsv(entries: Entry[], closing: number): string {
  const rows = entries.slice(0, MAX_ROWS);
  const balances = runningCash(rows, closing);
  const lines = [HEADERS.join(",")];

  rows.forEach((row, i) => {
    lines.push([
      csvField(row.at.slice(0, 10)),
      csvField(row.at.slice(11)),
      csvField(row.reference),
      csvField(KIND_LABELS[row.kind] ?? row.kind),
      csvField(direction(row)),
      csvField(row.party),
      csvField(row.staff),
      csvField(row.cash > 0 ? row.cash : null),
      csvField(row.cash < 0 ? -row.cash : null),
      csvField(balances[i]),
      csvField(row.income > 0 ? row.income : null),
      csvField(row.income < 0 ? -row.income : null),
      csvField(row.status),
      csvField(`${row.source}:${row.sourceId}`),
    ].join(","));
  });

  if (entries.length > MAX_ROWS) {
    lines.push("");
    lines.push(csvField(`Only the first ${MAX_ROWS.toLocaleString("en-US")} of ${entries.length.toLocaleString("en-US")} entries are in this file. Narrow the period.`));
  }

  // Without the byte order mark Excel reads the file as Latin-1 and mangles ₦ and every
  // accented name in it.
  return "﻿" + lines.join("\r\n") + "\r\n";
}

export const csvFilename = (from: string, to: string) => `finance-${from}_${to}.csv`;
