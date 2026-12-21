"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { rateFlashcard, readSchedule } from "@/lib/db/revision";
import { displayDate } from "@/lib/revision/dates";
import { recallRatings, type RecallRating } from "@/lib/revision/sm2";

export function FlashcardRecall({ id, visible }: { id: string; visible: boolean }) {
  const schedule = useLiveQuery(() => readSchedule(id).catch(() => null), [id]);
  const [status, setStatus] = useState<"ready" | "saving" | "saved" | "error">("ready");

  async function rate(quality: RecallRating) {
    if (status === "saving" || status === "saved") return;
    setStatus("saving");
    try {
      await rateFlashcard(id, quality);
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="grid gap-2">
      {visible && status !== "saved" && (
        <fieldset disabled={status === "saving"} className="flex flex-wrap gap-2">
          <legend className="mb-2 text-sm font-medium">How well did you recall it?</legend>
          {Object.entries(recallRatings).map(([label, quality]) => (
            <button key={quality} type="button"
              className="min-h-11 rounded-lg border border-line bg-surface px-4 text-sm font-medium hover:bg-selected disabled:opacity-60"
              onClick={() => void rate(quality)}>{label}</button>
          ))}
        </fieldset>
      )}
      {schedule?.kind === "flashcard" && <p role="status">Next recommended revision · {displayDate(schedule.date)}</p>}
      {status === "error" && <p role="alert">This rating could not be saved. You can try again.</p>}
    </div>
  );
}
