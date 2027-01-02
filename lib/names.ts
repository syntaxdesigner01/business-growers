// A person's name in three parts. Used by the forms and by the server, so both agree on what
// counts as complete and on how the parts go back together.
//
// The joined name stays the one everything else reads: emails, payroll, lists and history.

export interface NameParts { first: string; middle: string; surname: string }

const tidy = (value: unknown) => String(value ?? "").trim().replace(/\s+/g, " ");

export const joinName = (name: Partial<NameParts>): string =>
  [name.first, name.middle, name.surname].map(tidy).filter(Boolean).join(" ");

/** A first name and a surname. The middle name is always optional. */
export const nameComplete = (name: Partial<NameParts>): boolean => tidy(name.first) !== "" && tidy(name.surname) !== "";

/**
 * A starting point for a name saved before it was split: first word, last word, and whatever is
 * between. It is only a guess, so it fills a form for a person to check and is never saved by itself.
 */
export function guessParts(full: unknown): NameParts {
  const words = tidy(full).split(" ").filter(Boolean);
  if (words.length < 2) return { first: words[0] ?? "", middle: "", surname: "" };
  return { first: words[0], middle: words.slice(1, -1).join(" "), surname: words[words.length - 1] };
}

/** What a form starts from: the saved parts, or the guess when the record has none. */
export const partsOf = (row: { name?: unknown; first_name?: string | null; middle_name?: string | null; surname?: string | null }): NameParts =>
  row.first_name && row.surname
    ? { first: row.first_name, middle: row.middle_name ?? "", surname: row.surname }
    : guessParts(row.name);

/** The three fields as the API takes them. */
export const nameBody = (name: Partial<NameParts>) =>
  ({ first_name: tidy(name.first), middle_name: tidy(name.middle), surname: tidy(name.surname) });
