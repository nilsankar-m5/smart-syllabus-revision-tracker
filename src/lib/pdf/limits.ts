export const pdfLimits = { bytes: 10_000_000, pages: 100, characters: 200_000 } as const;

export class PdfImportError extends Error {}

export function validatePdfFile(file: Pick<File, "name" | "size" | "type">) {
  if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
    throw new PdfImportError("Choose a PDF document.");
  }
  if (!file.size) throw new PdfImportError("The selected PDF is empty.");
  if (file.size > pdfLimits.bytes) throw new PdfImportError("This PDF exceeds the 10 MB file limit.");
}

export function validatePdfPages(count: number) {
  if (count > pdfLimits.pages) throw new PdfImportError("This PDF exceeds the 100-page limit.");
}

export function validatePdfCharacters(count: number) {
  if (count > pdfLimits.characters) throw new PdfImportError("This PDF exceeds the 200,000 extracted-character limit.");
}
