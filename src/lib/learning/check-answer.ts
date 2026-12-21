function normalizeAnswer(text: string) {
  return text.normalize("NFKC").trim().replace(/\s+/gu, " ").toLowerCase();
}

export function checkAnswer(response: string, savedAnswer: string): "empty" | "match" | "different" {
  const normalized = normalizeAnswer(response);
  if (!normalized) return "empty";
  return normalized === normalizeAnswer(savedAnswer) ? "match" : "different";
}
