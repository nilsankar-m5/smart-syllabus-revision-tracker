export function localDate(date = new Date()) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${String(date.getFullYear()).padStart(4, "0")}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseCalendarDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) || !parsed.toISOString().startsWith(date) ? null : parsed;
}

export function addCalendarDays(date: string, days: number) {
  const parsed = parseCalendarDate(date);
  if (!parsed) throw new RangeError("Invalid calendar date.");
  parsed.setUTCDate(parsed.getUTCDate() + days);
  const next = parsed.toISOString().split("T")[0];
  if (!parseCalendarDate(next)) throw new RangeError("The next calendar date is out of range.");
  return next;
}

export function displayDate(date: string) {
  const parsed = parseCalendarDate(date);
  return parsed ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" }).format(parsed) : date;
}
