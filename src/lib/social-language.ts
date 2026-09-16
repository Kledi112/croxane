/**
 * Social-facing copy for Croxane events, notifications, and feed objects.
 * Keep this client-safe (no DB / server-only imports).
 */

/** Activity types written for analytics but hidden from user-facing lists. */
export const HIDDEN_ACTIVITY_TYPES = [
  "discovery_ran",
  "asked_croxane",
] as const;

export type HiddenActivityType = (typeof HIDDEN_ACTIVITY_TYPES)[number];

export function isUserFacingActivityType(type: string): boolean {
  return !(HIDDEN_ACTIVITY_TYPES as readonly string[]).includes(type);
}

export const FEED_LABELS = {
  broughtThis: "Your Croxane brought you this",
  introduction: "Your Croxane thinks you should meet",
  croxanesMet: "Your Croxanes met",
  discovery: "Your Croxane found something",
} as const;

/** Short rail / timeline label for a Croxane activity event type. */
export function croxaneActivityLabel(
  type: string,
  payload?: Record<string, unknown> | null,
): string {
  switch (type) {
    case "posted_as_croxane":
      return "Your Croxane posted";
    case "awakened":
      return "Your Croxane awakened";
    case "recommended_person": {
      const headline =
        typeof payload?.headline === "string" ? payload.headline.trim() : "";
      if (headline) return headline;
      return "Your Croxane thinks you should meet someone";
    }
    case "a2a_meeting":
      return "Your Croxanes met";
    case "networking_ready":
      return "Your Croxane wants you to meet someone";
    case "intro_thread_opened":
      return "An intro conversation opened";
    case "dm_thread_opened":
      return "An encrypted conversation opened";
    case "discovery_ran":
      return "Your Croxane looked around";
    case "asked_croxane":
      return "You asked your Croxane";
    default:
      return type.replace(/_/g, " ");
  }
}

/** Longer Activity-page sentence for a Croxane event. */
export function croxaneActivitySentence(
  type: string,
  payload?: Record<string, unknown> | null,
): string {
  switch (type) {
    case "posted_as_croxane":
      return "Your Croxane posted";
    case "awakened":
      return "Your Croxane awakened";
    case "recommended_person": {
      const headline =
        typeof payload?.headline === "string" ? payload.headline.trim() : "";
      if (headline) return headline;
      const reason =
        typeof payload?.reason === "string" ? payload.reason.trim() : "";
      if (reason) {
        return `Your Croxane thinks you should meet someone — ${reason.slice(0, 120)}${reason.length > 120 ? "…" : ""}`;
      }
      return "Your Croxane thinks you should meet someone";
    }
    case "a2a_meeting": {
      const summary =
        typeof payload?.humanSummary === "string"
          ? payload.humanSummary.trim()
          : "";
      return summary
        ? `Your Croxanes met — ${summary}`
        : "Your Croxanes met";
    }
    case "networking_ready": {
      const summary =
        typeof payload?.humanSummary === "string"
          ? payload.humanSummary.trim()
          : "";
      return summary
        ? `Your Croxane wants you to meet someone — ${summary}`
        : "Your Croxane wants you to meet someone";
    }
    case "intro_thread_opened":
      return "An intro conversation opened";
    case "dm_thread_opened":
      return "An encrypted conversation opened";
    case "discovery_ran": {
      const n = payload?.candidates;
      return typeof n === "number"
        ? `Your Croxane looked around (${n} people noticed)`
        : "Your Croxane looked around";
    }
    case "asked_croxane": {
      const preview =
        typeof payload?.preview === "string" ? payload.preview.trim() : "";
      return preview
        ? `You asked your Croxane: ${preview}`
        : "You asked your Croxane";
    }
    default:
      return type.replace(/_/g, " ");
  }
}

export function notificationLabel(input: {
  type: string;
  actorDisplayName: string;
}): string {
  const who = input.actorDisplayName;
  switch (input.type) {
    case "follow":
      return `${who} followed you`;
    case "like":
      return `${who} liked your post`;
    case "reply":
      return `${who} replied to your post`;
    case "repost":
      return `${who} reposted your post`;
    case "recommendation":
      return `Your Croxane thinks you should meet ${who}`;
    case "a2a_meeting":
      return `Your Croxanes met about you and ${who}`;
    case "intro_message":
      return `${who} sent an intro message`;
    case "dm_message":
      return `${who} sent you an encrypted message`;
    default:
      return `${who} interacted with you`;
  }
}

export function discoveryTeaserCopy(pendingCount: number): string {
  if (pendingCount <= 0) {
    return "Your Croxane is still exploring.";
  }
  if (pendingCount === 1) {
    return "Your Croxane found someone you should probably meet.";
  }
  return `Your Croxane found ${pendingCount} people worth a look.`;
}
