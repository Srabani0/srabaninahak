/**
 * Shared JSON shapes stored in jsonb columns.
 * Kept dependency-free so both the DB layer and client components can import them.
 */

/** Minimal Tiptap/ProseMirror JSON node shape (compatible with @tiptap/core JSONContent). */
export interface RichTextMark {
  type: string;
  attrs?: Record<string, unknown>;
}

export interface RichTextNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: RichTextNode[];
  marks?: RichTextMark[];
  text?: string;
}

export interface RichTextDoc {
  type: "doc";
  content?: RichTextNode[];
}

export interface Metric {
  label: string;
  value: number;
  /** e.g. "%", "+", "k", "ms" */
  suffix?: string;
  prefix?: string;
}

export interface Milestone {
  date: string; // ISO date or free-form label ("Q3 2026")
  title: string;
  description?: string;
  done: boolean;
}

export interface LinkItem {
  label: string;
  url: string;
}

export type SocialPlatform =
  | "linkedin"
  | "github"
  | "instagram"
  | "x"
  | "behance"
  | "dribbble"
  | "youtube"
  | "medium"
  | "website"
  | "other";

export interface SocialLink {
  platform: SocialPlatform;
  label: string;
  url: string;
}

export interface Stat {
  label: string;
  /** Can have up to 2 decimals (e.g. 4.8); the counter shows the same precision. */
  value: number;
  /**
   * Optional text shown instead of the number (e.g. "Winner", "State level").
   * Text stats are not animated.
   */
  text?: string;
  /** Shown before the number, e.g. "₹" or "#". */
  prefix?: string;
  suffix?: string;
}

/** Decimal places to display for a stat value (0–2). */
export function statDecimals(value: number): number {
  const frac = String(value).split(".")[1] ?? "";
  return Math.min(frac.length, 2);
}

export interface TimelineItem {
  year: string;
  title: string;
  description: string;
}

export interface ValueItem {
  title: string;
  description: string;
}

export interface WhatIDoItem {
  area: "design" | "frontend" | "backend" | "qa";
  title: string;
  description: string;
  tools: string[];
}

export interface CreativeBlock {
  instagramHandle: string;
  instagramUrl: string;
  tagline: string;
  description: string;
  topics: string[];
}

export interface SeoSettings {
  title: string;
  description: string;
  keywords: string[];
  ogImageUrl?: string;
}

export type Availability = "open" | "limited" | "busy";

/** Which part of the hero photo stays in frame when it is cropped to 4:5. */
export const HERO_PHOTO_POSITIONS = ["top", "center", "bottom"] as const;
export type HeroPhotoPosition = (typeof HERO_PHOTO_POSITIONS)[number];

export interface EducationItem {
  institution: string;
  degree: string;
  field?: string;
  start: string; // "2023"
  end?: string; // "2026" — omit when current
  current?: boolean;
  description?: string;
}

/** An image stored inside a JSON column (repeaters). */
export interface ImageRef {
  url: string;
  publicId: string | null;
  alt: string;
}

/** Sketch → wireframe → UI design → build → test. */
export const PROCESS_STAGES = ["sketch", "wireframe", "ui", "build", "test"] as const;
export type ProcessStageKey = (typeof PROCESS_STAGES)[number];
export const PROCESS_STAGE_LABELS: Record<ProcessStageKey, string> = {
  sketch: "Sketch",
  wireframe: "Wireframe",
  ui: "UI design",
  build: "Build",
  test: "Test",
};

export interface ProcessStage {
  stage: ProcessStageKey;
  title?: string;
  description?: string;
  image?: ImageRef;
}

export interface DesignColor {
  name: string;
  hex: string;
}

export type DesignShotKind = "figma" | "before" | "after" | "component" | "other";
export interface DesignShot {
  kind: DesignShotKind;
  caption?: string;
  image?: ImageRef;
}

/** One row of the sample test-case table on a QA case study. */
export interface TestSample {
  area: string;
  testCase: string;
  expected: string;
  result: "pass" | "fail" | "blocked";
}

export interface BugSeverity {
  severity: "critical" | "high" | "medium" | "low";
  count: number;
}

/** What kind of work a project is; stored in projects.category and used by the /projects filter. */
export const PROJECT_TYPES = ["Product", "Client", "QA", "Event", "Practice"] as const;

/** Winner > Runner-up > Finalist/Selected > Organiser > Participant > Applicant. */
export const ACHIEVEMENT_OUTCOMES = ["winner", "runner_up", "finalist", "selected", "organizer", "participant", "applicant"] as const;
export type AchievementOutcome = (typeof ACHIEVEMENT_OUTCOMES)[number];

export interface CreativePost {
  image?: ImageRef;
  url?: string;
  caption?: string;
}
