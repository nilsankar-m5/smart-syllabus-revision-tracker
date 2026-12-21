import { describe, expect, it } from "vitest";
import { pdfLimits, validatePdfCharacters, validatePdfFile, validatePdfPages } from "../../src/lib/pdf/limits";

describe("PDF import limits", () => {
  it("accepts values exactly at each limit", () => {
    expect(() => validatePdfFile({ name: "sample.pdf", size: pdfLimits.bytes, type: "" })).not.toThrow();
    expect(() => validatePdfPages(pdfLimits.pages)).not.toThrow();
    expect(() => validatePdfCharacters(pdfLimits.characters)).not.toThrow();
  });

  it("rejects the next byte, page or extracted character", () => {
    expect(() => validatePdfFile({ name: "sample.pdf", size: pdfLimits.bytes + 1, type: "" })).toThrow("10 MB");
    expect(() => validatePdfPages(pdfLimits.pages + 1)).toThrow("100-page");
    expect(() => validatePdfCharacters(pdfLimits.characters + 1)).toThrow("200,000");
  });
});
