import type { FeedItem } from "@/lib/feed";
import { PostCard } from "@/components/feed/PostCard";
import { IntroductionCard } from "@/components/feed/IntroductionCard";
import { CroxanesMetCard } from "@/components/feed/CroxanesMetCard";
import { DiscoveryTeaser } from "@/components/feed/DiscoveryTeaser";

type FeedItemRendererProps = {
  item: FeedItem;
};

export function FeedItemRenderer({ item }: FeedItemRendererProps) {
  switch (item.kind) {
    case "post":
      return (
        <PostCard
          post={item.post}
          foundForYou={item.broughtByCroxane}
          why={item.why}
        />
      );
    case "introduction":
      return <IntroductionCard rec={item.rec} />;
    case "croxanes_met":
      return <CroxanesMetCard meeting={item.meeting} />;
    case "discovery_teaser":
      return <DiscoveryTeaser pendingCount={item.pendingCount} />;
    default:
      return null;
  }
}
