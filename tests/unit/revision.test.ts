import { expect, it } from "vitest";
import { buildRevisionCalendar } from "../../src/lib/calendar/revision-calendar";
import { addCalendarDays, localDate, parseCalendarDate } from "../../src/lib/revision/dates";
import { recallRatings, scheduleRecall } from "../../src/lib/revision/sm2";

it("uses classical initial intervals, prior ease, and ceiling rounding", () => {
  expect(recallRatings).toEqual({ Again: 1, Hard: 3, Medium: 4, Easy: 5 });
  const first = scheduleRecall(undefined, 5, "2028-02-28");
  expect(first).toEqual({ repetitions: 1, ease: 2.6, intervalDays: 1, date: "2028-02-29" });
  const second = scheduleRecall(first, 4, first.date);
  expect(second).toEqual({ repetitions: 2, ease: 2.6, intervalDays: 6, date: "2028-03-06" });
  expect(scheduleRecall(second, 3, second.date)).toEqual({ repetitions: 3, ease: 2.46, intervalDays: 16, date: "2028-03-22" });
  expect(scheduleRecall({ repetitions: 2, ease: 2.35, intervalDays: 6 }, 4, "2026-01-01").intervalDays).toBe(15);
});

it("resets repetitions after Again and floors ease", () => {
  const retry = scheduleRecall({ repetitions: 4, ease: 1.4, intervalDays: 21 }, 1, "2026-12-31");
  expect(retry).toEqual({ repetitions: 0, ease: 1.3, intervalDays: 1, date: "2027-01-01" });
  expect(scheduleRecall(retry, 3, retry.date)).toEqual({ repetitions: 1, ease: 1.3, intervalDays: 1, date: "2027-01-02" });
});

it("uses local date fields and adds calendar days across DST and month boundaries", () => {
  expect(localDate(new Date(2026, 2, 7, 23, 45))).toBe("2026-03-07");
  expect(addCalendarDays("2026-03-07", 2)).toBe("2026-03-09");
  expect(addCalendarDays("2026-10-31", 2)).toBe("2026-11-02");
  expect(parseCalendarDate("2026-02-29")).toBeNull();
  expect(parseCalendarDate("2026-2-09")).toBeNull();
});

it("exports dated events with exclusive end dates, stable IDs and escaped UTF-8 lines", () => {
  const calendar = buildRevisionCalendar([{
    id: "synthetic-id", kind: "manual", subjectId: "subject", chapterId: "chapter", subject: "Étude, sujet; avancé".repeat(8),
    chapter: "Unit \\ One\nOverview", date: "2028-02-29", durationMinutes: 25,
    createdAt: 0, updatedAt: Date.UTC(2028, 1, 20, 12), sequence: 2,
  }]);
  const lines = calendar.split("\r\n");
  expect(lines.every((line) => Buffer.byteLength(line, "utf8") <= 75)).toBe(true);
  const unfolded = calendar.replace(/\r\n /g, "");
  expect(unfolded).toContain("UID:synthetic-id@smart-syllabus-revision-tracker\r\nDTSTAMP:20280220T120000Z\r\nSEQUENCE:2");
  expect(unfolded).toContain("DTSTART;VALUE=DATE:20280229\r\nDTEND;VALUE=DATE:20280301");
  expect(unfolded).toContain("Étude\\, sujet\\; avancé");
  expect(unfolded).toContain("DESCRIPTION:Unit \\\\ One\\nOverview\\nPlanned duration: 25 minutes");
  expect(calendar.endsWith("END:VCALENDAR\r\n")).toBe(true);
});
