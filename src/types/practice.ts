import type { PracticeKind } from "./imported-material";
import type { ReadingTarget } from "./reading";

export interface PracticeActivity extends ReadingTarget {
  id: string;
  kind: "practice";
  practiceItemId: string;
  itemKind: PracticeKind;
  action: "reveal" | "check";
  occurredAt: number;
}
