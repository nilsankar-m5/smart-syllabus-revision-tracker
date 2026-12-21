import { addCalendarDays } from "./dates";

export const recallRatings = { Again: 1, Hard: 3, Medium: 4, Easy: 5 } as const;
export type RecallRating = typeof recallRatings[keyof typeof recallRatings];

export interface SM2State {
  repetitions: number;
  ease: number;
  intervalDays: number;
}

export function scheduleRecall(previous: SM2State | undefined, quality: RecallRating, date: string) {
  const { repetitions, ease, intervalDays } = previous ?? { repetitions: 0, ease: 2.5, intervalDays: 0 };
  const gap = 5 - quality;
  const nextEase = Math.max(1.3, Math.round((ease + 0.1 - gap * (0.08 + gap * 0.02)) * 100) / 100);
  const nextRepetitions = quality < 3 ? 0 : repetitions + 1;
  let interval = 1;
  if (nextRepetitions === 2) interval = 6;
  if (nextRepetitions > 2) interval = Math.ceil(intervalDays * Math.round(ease * 100) / 100);
  return { repetitions: nextRepetitions, ease: nextEase, intervalDays: interval, date: addCalendarDays(date, interval) };
}
