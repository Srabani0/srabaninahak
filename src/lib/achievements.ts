import type { AchievementOutcome } from "@/types/content";

type Level = "college" | "institution" | "inter_college" | "university" | "district" | "state" | "national" | "international";

export const OUTCOME_RANK: Record<AchievementOutcome, number> = {
  winner: 0,
  runner_up: 1,
  finalist: 2,
  selected: 3,
  organizer: 4,
  participant: 5,
  applicant: 6,
};

export const LEVEL_RANK: Record<Level, number> = { international: 0, national: 1, state: 2, district: 3, university: 4, inter_college: 5, institution: 6, college: 7 };

export const OUTCOME_LABEL: Record<AchievementOutcome, string> = {
  winner: "Winner",
  runner_up: "2nd place",
  finalist: "Finalist",
  selected: "Selected",
  organizer: "Organiser",
  participant: "Participant",
  applicant: "Applied",
};

export const LEVEL_LABEL: Record<Level, string> = {
  college: "College level",
  institution: "Institution level",
  inter_college: "Inter-college",
  university: "University level",
  district: "District level",
  state: "State level",
  national: "National level",
  international: "International",
};

/** Applications still waiting for a result are listed apart from actual results. */
export const isInProgress = (a: { outcome: AchievementOutcome }) => a.outcome === "applicant";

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
