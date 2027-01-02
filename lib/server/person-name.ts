import { joinName, nameComplete } from "../names";
import { HttpError } from "./api/errors";
import { requiredText, text } from "./validate";

/** How a name is saved. The parts are null on a record made before names were split. */
export interface SavedName {
  fullName: string;
  firstName: string | null;
  middleName: string | null;
  surname: string | null;
}

const blank = (value: unknown) => value === undefined || value === null || String(value).trim() === "";

/**
 * The name in a request, or null when it says nothing about one.
 *
 * `full_name` alone is still taken: a collector's phone may be holding a saver written down by
 * an older version of the app, and that person must not be lost for want of a surname box.
 */
export function readName(input: Readonly<Record<string, unknown>>): SavedName | null {
  if (blank(input.first_name) && blank(input.middle_name) && blank(input.surname)) {
    return blank(input.full_name)
      ? null
      : { fullName: requiredText(input.full_name), firstName: null, middleName: null, surname: null };
  }
  const first = text(input.first_name, 60);
  const middle = text(input.middle_name, 60);
  const surname = text(input.surname, 60);
  const parts = { first: first ?? "", middle: middle ?? "", surname: surname ?? "" };
  if (!nameComplete(parts)) throw HttpError.badRequest("Give their first name and surname.");
  return { fullName: requiredText(joinName(parts)), firstName: first, middleName: middle, surname };
}

export function requiredName(input: Readonly<Record<string, unknown>>): SavedName {
  const name = readName(input);
  if (name === null) throw HttpError.badRequest("Give their first name and surname.");
  return name;
}
