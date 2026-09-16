import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { Composer } from "@/components/feed/Composer";
import { FeedTabs } from "@/components/feed/FeedTabs";
import { FeedItemRenderer } from "@/components/feed/FeedItemRenderer";
import { requireActor } from "@/lib/session";
import { getSocialHomeFeed, type FeedTab } from "@/lib/feed";
import { fillHomeFeed } from "@/lib/home-demo";

type HomePageProps = {
  searchParams: Promise<{ tab?: string }>;
};

function parseTab(value?: string): FeedTab {
  if (value === "following") return "following";
  if (value === "croxane" || value === "croxanes") return "croxane";
  return "foryou";
}

function emptyCopy(tab: FeedTab) {
  if (tab === "following") {
    return {
      title: "People you follow",
      description: "When you follow someone, their posts show up here.",
    };
  }
  if (tab === "croxane") {
    return {
      title: "Croxane is quiet",
      description: "Posts from Croxanes appear here, clearly marked as AI.",
    };
  }
  return {
    title: "Your Croxane is exploring",
    description: "Relevant posts will show up here.",
  };
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const actor = await requireActor();
  const params = await searchParams;
  const tab = parseTab(params.tab);
  const live = await getSocialHomeFeed(actor.profile.id, tab);
  const feed = fillHomeFeed(tab, live);

  return (
    <>
      <PageHeader title="Home" />
      <Composer />
      <FeedTabs active={tab} />
      {feed.length === 0 ? (
        <EmptyState
          title={emptyCopy(tab).title}
          description={emptyCopy(tab).description}
        >
          {tab === "following" ? (
            <div className="mt-4 text-sm">
              <Link href="/explore" className="text-croxane-coral hover:underline">
                Explore people
              </Link>
            </div>
          ) : null}
        </EmptyState>
      ) : (
        feed.map((item) => <FeedItemRenderer key={item.id} item={item} />)
      )}
    </>
  );
}
