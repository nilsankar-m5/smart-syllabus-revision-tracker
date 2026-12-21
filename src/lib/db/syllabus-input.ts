export const titleLimit = 120;
export const remarksLimit = 1000;

export class SyllabusError extends Error {}

export function validateTitle(value: string, label: string) {
  const title = value.trim();
  if (!title) throw new SyllabusError(`${label} is required.`);
  if (title.length > titleLimit) {
    throw new SyllabusError(`${label} must be ${titleLimit} characters or fewer.`);
  }
  return title;
}

export function validateSubject(name: string, remarks: string) {
  const trimmedName = validateTitle(name, "Subject name");
  const trimmedRemarks = remarks.trim();
  if (trimmedRemarks.length > remarksLimit) {
    throw new SyllabusError(`Remarks must be ${remarksLimit} characters or fewer.`);
  }
  return { name: trimmedName, remarks: trimmedRemarks };
}
