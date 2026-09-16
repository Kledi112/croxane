import Link from "next/link";

export type ExploreTab = "recommended" | "follow";

const tabs: { id: ExploreTab; label: string }[] = [
  { id: "recommended", label: "Recommended for you" },
  { id: "follow", label: "Who to follow" },
];

type ExploreTabsProps = {
  active: ExploreTab;
};

export function ExploreTabs({ active }: ExploreTabsProps) {
  return (
    <div className="flex border-b border-croxane-border">
      {tabs.map((tab) => {
        const isActive = tab.id === active;
        return (
          <Link
            key={tab.id}
            href={`/explore?tab=${tab.id}`}
            className={`flex-1 px-2 py-3 text-center text-sm transition-colors sm:px-3 ${
              isActive
                ? "border-b-2 border-croxane-coral font-semibold text-croxane-white"
                : "text-croxane-muted hover:text-croxane-white"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}

export function parseExploreTab(value?: string): ExploreTab {
  if (value === "follow" || value === "people") return "follow";
  return "recommended";
}
