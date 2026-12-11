import type { AchievementOutcome } from "@/types/content";

type Level = "college" | "university" | "state" | "national" | "international";

export const OUTCOME_RANK: Record<AchievementOutcome, number> = {
  winner: 0,
  finalist: 1,
  selected: 2,
  organizer: 3,
  participant: 4,
  applicant: 5,
};

export const LEVEL_RANK: Record<Level, number> = { international: 0, national: 1, state: 2, university: 3, college: 4 };

export const OUTCOME_LABEL: Record<AchievementOutcome, string> = {
  winner: "Winner",
  finalist: "Finalist",
  selected: "Selected",
  organizer: "Organiser",
  participant: "Participant",
  applicant: "Applied",
};

export const LEVEL_LABEL: Record<Level, string> = {
  college: "College level",
  university: "University level",
  state: "State level",
  national: "National level",
  international: "International",
};

/** Actual results first: wins → finalists → … → applications; then bigger stage; then newest. */
export function compareAchievements(
  a: { outcome: AchievementOutcome; level: Level; date: string; sortOrder?: number },
  b: { outcome: AchievementOutcome; level: Level; date: string; sortOrder?: number },
): number {
  return (
    (OUTCOME_RANK[a.outcome] ?? 9) - (OUTCOME_RANK[b.outcome] ?? 9) ||
    (LEVEL_RANK[a.level] ?? 9) - (LEVEL_RANK[b.level] ?? 9) ||
    b.date.localeCompare(a.date) ||
    (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
  );
}
