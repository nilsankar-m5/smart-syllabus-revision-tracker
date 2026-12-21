import type { ManualSession } from "../../types/revision";
import { addCalendarDays } from "../revision/dates";

type ExportSession = ManualSession & { subject: string; chapter?: string };

function escapeText(text: string) {
  return text.replaceAll("\\", "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/[,;]/g, "\\$&");
}

function foldLine(line: string) {
  const encoder = new TextEncoder();
  const fragments = [];
  let fragment = "";
  let length = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (length + bytes > 75) {
      fragments.push(fragment);
      fragment = " ";
      length = 1;
    }
    fragment += char;
    length += bytes;
  }
  fragments.push(fragment);
  return fragments.join("\r\n");
}

export function buildRevisionCalendar(sessions: ExportSession[]) {
  const dateValue = (date: string) => date.replaceAll("-", "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Nilsankar's Lab//Smart Syllabus Revision Tracker//EN", "CALSCALE:GREGORIAN"];
  for (const session of sessions) {
    const scope = session.chapter ?? "All chapters";
    const description = session.durationMinutes ? `${scope}\nPlanned duration: ${session.durationMinutes} minutes` : scope;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${session.id}@smart-syllabus-revision-tracker`,
      `DTSTAMP:${new Date(session.updatedAt).toISOString().replace(/[-:]|\.\d{3}/g, "")}`,
      `SEQUENCE:${session.sequence}`,
      `DTSTART;VALUE=DATE:${dateValue(session.date)}`,
      `DTEND;VALUE=DATE:${dateValue(addCalendarDays(session.date, 1))}`,
      `SUMMARY:${escapeText(`Revision: ${session.subject}`)}`,
      `DESCRIPTION:${escapeText(description)}`,
      "END:VEVENT",
    );
  }
  return [...lines, "END:VCALENDAR", ""].map(foldLine).join("\r\n");
}
