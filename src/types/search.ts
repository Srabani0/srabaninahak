export type SearchGroup = "Pages" | "Projects" | "Achievements" | "Ventures" | "Leadership" | "Writing";

export interface SearchItem {
  id: string;
  group: SearchGroup;
  title: string;
  /** Secondary line (summary, organizer, date…). */
  subtitle?: string;
  href: string;
  /** Extra words that should match (tech stack, tags, category). */
  keywords?: string;
}

export interface SearchIndex {
  items: SearchItem[];
  contact: {
    email: string;
    whatsappNumber: string;
    whatsappMessage: string;
    resumeUrl: string | null;
  };
}
