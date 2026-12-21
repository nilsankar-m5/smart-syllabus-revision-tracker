import { describe, expect, it } from "vitest";
import { remarksLimit, titleLimit, validateSubject, validateTitle } from "../../src/lib/db/syllabus-input";

describe("syllabus input", () => {
  it("trims titles and optional remarks", () => {
    expect(validateSubject("  Physics  ", " Semester 1 ")).toEqual({ name: "Physics", remarks: "Semester 1" });
    expect(validateSubject("Physics", "   ").remarks).toBe("");
  });

  it("rejects blank titles at every level", () => {
    for (const label of ["Subject name", "Unit title", "Topic title"]) {
      expect(() => validateTitle(" \n ", label)).toThrow(`${label} is required.`);
    }
  });

  it("enforces limits without truncating valid input", () => {
    const valid = "x".repeat(titleLimit);
    expect(validateTitle(valid, "Topic title")).toBe(valid);
    expect(() => validateTitle(valid + "x", "Topic title")).toThrow("characters or fewer");
    const remarks = "x".repeat(remarksLimit);
    expect(validateSubject("Physics", remarks).remarks).toBe(remarks);
    expect(() => validateSubject("Physics", remarks + "x")).toThrow("Remarks must be");
  });
});
