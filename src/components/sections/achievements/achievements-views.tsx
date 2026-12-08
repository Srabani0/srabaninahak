"use client";

import { List, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

import { useExperience } from "@/components/animations/experience-provider";
import { cn } from "@/lib/utils";
import { Constellation, type ConstellationStar } from "./constellation";

type View = "sky" | "list";

/** Tabs: constellation (default) ↔ plain timeline list (default in recruiter mode). */
export function AchievementsViews({ stars, list }: { stars: ConstellationStar[]; list: React.ReactNode }) {
  const { mode, hydrated } = useExperience();
  const [view, setView] = useState<View>("sky");

  useEffect(() => {
    if (hydrated && mode === "recruiter") setView("list");
  }, [hydrated, mode]);

  const tabs: { id: View; label: string; Icon: typeof List }[] = [
    { id: "sky", label: "Constellation", Icon: Sparkles },
    { id: "list", label: "Timeline", Icon: List },
  ];

  return (
    <>
      <div role="tablist" aria-label="Achievements view" className="inline-flex rounded-full border-2 border-fg bg-surface p-1">
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            id={`tab-${id}`}
            role="tab"
            type="button"
            aria-selected={view === id}
            aria-controls={`panel-${id}`}
            onClick={() => setView(id)}
            className={cn("flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors", view === id ? "bg-fg text-bg" : "text-muted hover:text-fg")}
          >
            <Icon className="size-4" aria-hidden /> {label}
          </button>
        ))}
      </div>
      <div id="panel-sky" role="tabpanel" aria-labelledby="tab-sky" hidden={view !== "sky"} className="mt-10">
        {view === "sky" && <Constellation stars={stars} />}
      </div>
      <div id="panel-list" role="tabpanel" aria-labelledby="tab-list" hidden={view !== "list"} className="mt-4">
        {list}
      </div>
    </>
  );
}
