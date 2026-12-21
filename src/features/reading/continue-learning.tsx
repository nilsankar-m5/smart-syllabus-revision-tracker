"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { BookOpenCheck } from "lucide-react";
import { ActionLink, Card } from "@/components/ui/surfaces";
import { latestReading } from "@/lib/db/reading";

export function ContinueLearning() {
  const reading = useLiveQuery(() => latestReading().catch(() => null));
  if (!reading) return null;
  return (
    <Card tone="teal">
      <BookOpenCheck className="card-icon" aria-hidden="true" />
      <h2>Continue Learning</h2>
      <p className="wrap-anywhere">{reading.subject} · {reading.title}</p>
      <ActionLink href={reading.href}>Resume reading</ActionLink>
    </Card>
  );
}
