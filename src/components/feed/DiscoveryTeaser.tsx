import Link from "next/link";
import {
  discoveryTeaserCopy,
  FEED_LABELS,
} from "@/lib/social-language";

type DiscoveryTeaserProps = {
  pendingCount: number;
};

export function DiscoveryTeaser({ pendingCount }: DiscoveryTeaserProps) {
  return (
    <article className="border-b border-croxane-border px-5 py-5">
      <div className="flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-croxane-coral" />
        <p className="text-xs tracking-[0.12em] text-croxane-coral uppercase">
          {FEED_LABELS.discovery}
        </p>
      </div>
      <p className="mt-3 text-sm text-croxane-white">
        {discoveryTeaserCopy(pendingCount)}
      </p>
      <Link
        href="/network"
        className="mt-3 inline-block text-xs font-medium text-croxane-coral hover:underline"
      >
        Open Network →
      </Link>
    </article>
  );
}
