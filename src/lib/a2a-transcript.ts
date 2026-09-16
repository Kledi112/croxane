export type DialogueLine = {
  speaker: string;
  text: string;
};

/** Human-readable A2A turns; omits privateNotesForAudit. Safe for client bundles. */
export function formatA2ATranscript(
  transcript:
    | Array<{ role: string; content: Record<string, unknown> }>
    | null
    | undefined,
  labels: { initiator: string; target: string },
): DialogueLine[] {
  if (!transcript?.length) return [];
  const lines: DialogueLine[] = [];

  for (const turn of transcript) {
    const c = turn.content || {};
    if (turn.role === "initiator") {
      const text =
        String(c.opening || c.response || "").trim() ||
        JSON.stringify(c).slice(0, 400);
      lines.push({
        speaker: `${labels.initiator}'s Croxane`,
        text,
      });
    } else if (turn.role === "target") {
      const text =
        String(c.response || c.opening || "").trim() ||
        JSON.stringify(c).slice(0, 400);
      lines.push({
        speaker: `${labels.target}'s Croxane`,
        text,
      });
    }
    // synthesis omitted — humanSummary + angles already on the card
  }
  return lines;
}

/** Serializable meeting card shape for UI (no DB imports). */
export type MeetingCard = {
  id: string;
  status: string;
  mutualInterest: boolean | null;
  humanSummary: string | null;
  collaborationAngles: string[] | null;
  transcript: Array<{ role: string; content: Record<string, unknown> }> | null;
  initiatorUsername: string;
  targetUsername: string;
  createdAt: Date;
  completedAt: Date | null;
  recommendationId: string;
  otherProfileId: string;
  otherUsername: string;
  otherDisplayName: string;
  isFollowing: boolean;
  iAmInitiator: boolean;
};
