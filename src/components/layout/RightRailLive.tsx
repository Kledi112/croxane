"use client";

import { useCallback, useEffect, useState } from "react";
import { CroxaneDiscoveries } from "@/components/home/CroxaneDiscoveries";
import { ActivityRail } from "@/components/home/ActivityRail";
import { CroxaneMissionModal } from "@/components/croxane/CroxaneMissionModal";
import {
  fillActivity,
  type HomeActivityLine,
  type HomeDiscovery,
} from "@/lib/home-demo";
import { notificationLabel } from "@/lib/social-language";
import type { NotificationItem } from "@/components/feed/NotificationList";

export type RightRailSummary = {
  unread: number;
  pendingRecommendations: number;
  networkingReady: number;
  croxaneActive: boolean;
  hasPersona: boolean;
  discoveries: HomeDiscovery[];
  latest: Array<
    Omit<NotificationItem, "createdAt" | "readAt"> & {
      createdAt: string;
      readAt: string | null;
    }
  >;
};

const POLL_MS = 20_000;
const HUMAN_ACTIVITY_TYPES = new Set([
  "follow",
  "like",
  "reply",
  "repost",
  "intro_message",
  "dm_message",
]);

type RightRailLiveProps = {
  initial: RightRailSummary;
};

function toActivity(items: RightRailSummary["latest"]): HomeActivityLine[] {
  return items
    .filter((item) => HUMAN_ACTIVITY_TYPES.has(item.type))
    .map((item) => ({
      id: item.id,
      text: notificationLabel({
        type: item.type,
        actorDisplayName: item.actorDisplayName,
      }),
    }));
}

export function RightRailLive({ initial }: RightRailLiveProps) {
  const [data, setData] = useState<RightRailSummary>(initial);
  const [missionOpen, setMissionOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications/summary", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!res.ok) return;
      const json = (await res.json()) as Pick<
        RightRailSummary,
        "unread" | "latest" | "pendingRecommendations" | "networkingReady"
      >;
      setData((prev) => ({
        ...prev,
        unread: json.unread,
        latest: json.latest,
        pendingRecommendations: json.pendingRecommendations,
        networkingReady: json.networkingReady,
      }));
    } catch {
      /* keep last good snapshot */
    }
  }, []);

  useEffect(() => {
    setData(initial);
  }, [initial]);

  useEffect(() => {
    void load();

    const onFocus = () => {
      void load();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void load();
      }
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void load();
      }
    }, POLL_MS);

    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(id);
    };
  }, [load]);

  const activity = fillActivity(toActivity(data.latest));

  return (
    <div className="space-y-4">
      <CroxaneDiscoveries
        discoveries={data.discoveries}
        onPutToWork={() => setMissionOpen(true)}
      />
      <ActivityRail items={activity.items} count={activity.count} />
      <CroxaneMissionModal
        open={missionOpen}
        onClose={() => setMissionOpen(false)}
        croxaneActive={data.croxaneActive}
        hasPersona={data.hasPersona}
      />
    </div>
  );
}
