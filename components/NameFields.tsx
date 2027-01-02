"use client";

import type { NameParts } from "@/lib/names";

/**
 * First name, middle name, surname. Every form that asks who somebody is uses this one, so they
 * all ask the same way. Side by side where there is room, one under the other on a phone.
 */
export function NameFields({ value, onChange, labelClass, inputClass, of = "", example = ["Ngozi", "Adaeze", "Eze"] }: {
  value: Partial<NameParts>;
  onChange: (part: keyof NameParts, text: string) => void;
  labelClass: string;
  inputClass: string;
  /** Whose name, when a form asks for more than one person: "Guarantor’s". */
  of?: string;
  example?: [string, string, string];
}) {
  const label = (text: string) => (of ? `${of} ${text.toLowerCase()}` : text);
  const field = (part: keyof NameParts, text: string, hint: string, optional = false) => (
    <label className={labelClass}>
      <span>{label(text)}{optional ? <span className="zd-name3-opt"> · optional</span> : null}</span>
      <input className={inputClass} type="text" autoComplete="off" maxLength={60} placeholder={`e.g. ${hint}`}
        value={value[part] ?? ""} onChange={(e) => onChange(part, e.target.value)} />
    </label>
  );
  return (
    <div className="zd-name3">
      {field("first", "First name", example[0])}
      {field("middle", "Middle name", example[1], true)}
      {field("surname", "Surname", example[2])}
    </div>
  );
}
