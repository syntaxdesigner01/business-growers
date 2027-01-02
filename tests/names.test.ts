import { describe, expect, it } from "vitest";
import { guessParts, joinName, nameBody, nameComplete, partsOf } from "@/lib/names";
import { readName, requiredName } from "@/lib/server/person-name";

describe("a name in three parts", () => {
  it("joins them in order, with or without a middle name", () => {
    expect(joinName({ first: " Ngozi ", middle: "Adaeze", surname: "Eze" })).toBe("Ngozi Adaeze Eze");
    expect(joinName({ first: "Ngozi", middle: "", surname: "Eze" })).toBe("Ngozi Eze");
  });

  it("needs a first name and a surname, never a middle name", () => {
    expect(nameComplete({ first: "Ngozi", surname: "Eze" })).toBe(true);
    expect(nameComplete({ first: "Ngozi", middle: "Adaeze", surname: " " })).toBe(false);
    expect(nameComplete({ surname: "Eze" })).toBe(false);
  });

  it("offers a starting point for a name saved whole", () => {
    expect(guessParts("Ngozi Ada Obi Eze")).toEqual({ first: "Ngozi", middle: "Ada Obi", surname: "Eze" });
    expect(guessParts("Ifunanya")).toEqual({ first: "Ifunanya", middle: "", surname: "" });
    expect(partsOf({ name: "Mary Ann Van Dyk", first_name: "Mary Ann", middle_name: null, surname: "Van Dyk" }))
      .toEqual({ first: "Mary Ann", middle: "", surname: "Van Dyk" });
  });
});

describe("the name in a request", () => {
  it("keeps the parts and the joined name", () => {
    expect(readName(nameBody({ first: "Ngozi", middle: "Adaeze", surname: "Eze" })))
      .toEqual({ fullName: "Ngozi Adaeze Eze", firstName: "Ngozi", middleName: "Adaeze", surname: "Eze" });
    expect(readName({ first_name: "Ngozi", middle_name: "", surname: "Eze" })?.middleName).toBeNull();
  });

  it("refuses half a name, and prefers the parts over a full name", () => {
    expect(() => readName({ first_name: "Ngozi", full_name: "Ngozi Eze" })).toThrow("first name and surname");
    expect(readName({ first_name: "Ngozi", surname: "Eze", full_name: "Somebody Else" })?.fullName).toBe("Ngozi Eze");
  });

  it("still takes a saver queued on a phone by the older app", () => {
    expect(requiredName({ full_name: "Market Woman" }))
      .toEqual({ fullName: "Market Woman", firstName: null, middleName: null, surname: null });
  });

  it("says nothing when the request does not mention a name", () => {
    expect(readName({ phone: "0803" })).toBeNull();
    expect(() => requiredName({ phone: "0803" })).toThrow("first name and surname");
  });
});
