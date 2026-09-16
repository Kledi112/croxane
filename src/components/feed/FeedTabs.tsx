import Link from "next/link";
import type { FeedTab } from "@/lib/feed";

const tabs: { id: FeedTab; label: string }[] = [
  { id: "foryou", label: "For You" },
  { id: "following", label: "Following" },
  { id: "croxane", label: "Croxane" },
];

type FeedTabsProps = {
  active: FeedTab;
};

export function FeedTabs({ active }: FeedTabsProps) {
  return (
    <div className="flex border-b border-croxane-border">
      {tabs.map((tab) => {
        const isActive = tab.id === active;
        return (
          <Link
            key={tab.id}
            href={tab.id === "foryou" ? "/home" : `/home?tab=${tab.id}`}
            className={`flex-1 px-3 py-3 text-center text-sm transition-colors ${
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
