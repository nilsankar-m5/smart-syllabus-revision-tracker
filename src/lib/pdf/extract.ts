import type { RawPage, TextRun } from "../learning/types";
import { reconstruct } from "../learning/preprocess";
import { pdfLimits, PdfImportError, validatePdfCharacters, validatePdfFile, validatePdfPages } from "./limits";

export async function extractPdf(file: File, signal: AbortSignal) {
  validatePdfFile(file);
  const header = await file.slice(0, 1024).text();
  if (!header.includes("%PDF-")) throw new PdfImportError("This file does not have a valid PDF header.");

  const [{ getDocument, PDFWorker }, buffer] = await Promise.all([
    import("pdfjs-dist"),
    file.arrayBuffer(),
  ]);
  signal.throwIfAborted();

  const port = new Worker(new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url), { type: "module" });
  const worker = PDFWorker.create({ port });
  const task = getDocument({
    data: new Uint8Array(buffer),
    worker,
    useWasm: false,
    stopAtErrors: true,
  });
  let cleanup: Promise<void> | undefined;
  function destroy() {
    cleanup ??= task.destroy().finally(() => {
      worker.destroy();
      port.terminate();
    });
    return cleanup;
  }
  const abort = () => { void destroy().catch(() => undefined); };
  signal.addEventListener("abort", abort, { once: true });

  try {
    const pdf = await task.promise;
    validatePdfPages(pdf.numPages);
    const { info } = await pdf.getMetadata();
    if ("EncryptFilterName" in info && info.EncryptFilterName) {
      throw new PdfImportError("This PDF is encrypted. Choose an unlocked copy.");
    }
    const labels = await pdf.getPageLabels();
    const pages: RawPage[] = [];
    let extractedCharacters = 0;

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      signal.throwIfAborted();
      const page = await pdf.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1 });
      const content = await page.getTextContent({ disableNormalization: true });
      const items: TextRun[] = content.items.flatMap((item) => "str" in item ? [item] : []);
      const lines = reconstruct(items, viewport);
      const text = lines.map((line) => line.text).join("\n");
      // Count Unicode code points, including reconstructed line breaks.
      for (let offset = 0; offset < text.length;) {
        offset += (text.codePointAt(offset) ?? 0) > 0xffff ? 2 : 1;
        extractedCharacters++;
        if (extractedCharacters > pdfLimits.characters) validatePdfCharacters(extractedCharacters);
      }
      pages.push({
        pageNumber, pageLabel: labels?.[pageNumber - 1] ?? null,
        width: viewport.width, height: viewport.height, rotation: viewport.rotation,
        text, lines, items,
      });
      page.cleanup();
    }

    if (!pages.some(({ text }) => /[\p{L}\p{N}\p{S}]/u.test(text))) {
      throw new PdfImportError("No selectable text was found. Scanned or image-only PDFs require a text version.");
    }
    return { source: file.name, pages };
  } catch (cause) {
    signal.throwIfAborted();
    if (cause instanceof PdfImportError) throw cause;
    if (cause instanceof Error && cause.name === "PasswordException") {
      throw new PdfImportError("This PDF is password-protected. Choose an unlocked copy.");
    }
    throw new PdfImportError("This PDF could not be read. It may be corrupted or use an unsupported format.");
  } finally {
    signal.removeEventListener("abort", abort);
    await destroy().catch(() => undefined);
  }
}
